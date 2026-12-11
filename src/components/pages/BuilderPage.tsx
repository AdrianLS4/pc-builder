import React, { useState, useEffect, useRef } from 'react';
import {
  ActivePage,
  AiBuildEvaluation,
  BuildConfiguration,
  CompatibilityReport,
  ComponentCategory,
  ComponentItem,
} from '../../types/pcBuilder';
import {
  CATEGORY_INFO,
  COMPONENTS_CATALOG,
} from '../../data/componentsData';
import {
  evaluateCompatibility,
  filterViableCatalog,
} from '../../utils/compatibilityEngine';
import { SummaryPage } from './SummaryPage';
import { ComponentSelect } from '../builder/ComponentSelect';
import { soundEffects } from '../../utils/soundEffects';
import { hardwareApiClient } from '../../services/hardwareApi';
import { RecentBuildsDropdown } from '../common/RecentBuildsDropdown';
import { recentBuildsStorage } from '../../utils/recentBuildsStorage';

interface BuilderPageProps {
  build: BuildConfiguration;
  catalog?: ComponentItem[];
  persistedAiEvaluation?: AiBuildEvaluation | null;
  persistedShareCode?: string | null;
  buildName?: string;
  onUpdateBuildName?: (name: string) => void;
  includeAssemblyService?: boolean;
  onUpdateIncludeAssemblyService?: (include: boolean) => void;
  targetBudgetUsd?: number | null;
  onPersistSharedBuild?: (
    shareCode: string,
    aiEvaluation?: AiBuildEvaluation | null,
    buildName?: string,
    includeAssemblyService?: boolean,
    overrideBuild?: BuildConfiguration,
  ) => void;
  onUpdateAiEvaluation?: (aiEvaluation: AiBuildEvaluation | null) => void;
  onSelectComponent: (
    component: ComponentItem,
    options?: { preserveShare?: boolean },
  ) => void;
  onRemoveComponent: (
    category: ComponentCategory,
    options?: { preserveShare?: boolean },
  ) => void;
  onLoadPreset?: (presetId: string) => void;
  onClearBuild?: () => void;
  onNavigate: (page: ActivePage) => void;
  initialStep?: 'select' | 'summary';
  onBackToWizard?: () => void;
  onLoadSharedBuild?: (code: string) => void;
}

export const BuilderPage: React.FC<BuilderPageProps> = ({
  build,
  catalog = COMPONENTS_CATALOG,
  persistedAiEvaluation = null,
  persistedShareCode = null,
  buildName = 'Mi Ensamble Personalizado',
  onUpdateBuildName,
  includeAssemblyService = false,
  onUpdateIncludeAssemblyService,
  targetBudgetUsd = null,
  onPersistSharedBuild,
  onUpdateAiEvaluation,
  onSelectComponent,
  onRemoveComponent,
  onClearBuild,
  onNavigate,
  initialStep = 'select',
  onBackToWizard,
  onLoadSharedBuild,
}) => {
  const [step, setStep] = useState<'select' | 'summary'>(initialStep);
  const [openCategory, setOpenCategory] = useState<ComponentCategory | null>(null);
  const [remoteReport, setRemoteReport] = useState<CompatibilityReport | null>(null);
  const [remoteShareCode, setRemoteShareCode] = useState<string | null>(persistedShareCode);
  const [aiEvaluation, setAiEvaluation] = useState<AiBuildEvaluation | null>(persistedAiEvaluation);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const autoEvaluatedWizardRef = useRef<string | null>(null);
  const wizardEvalSeqRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const categoriesOrder: ComponentCategory[] = [
    'cpu',
    'cooler',
    'motherboard',
    'ram',
    'storage',
    'gpu',
    'case',
    'psu',
  ];

  // Pre-filtrar catálogo del armador (Opción B) sin afectar AdminArticlesPage en App.tsx
  const viableCatalog = React.useMemo(
    () => filterViableCatalog(catalog),
    [catalog],
  );

  const localReport = evaluateCompatibility(build);
  const report = remoteReport ?? localReport;
  const installedCount = Object.values(build).filter(Boolean).length;
  const nextPendingCategory = categoriesOrder.find((cat) => !build[cat]) ?? null;
  const buildProgress = Math.round((installedCount / 8) * 100);
  const totalPriceUSD = Object.values(build).reduce(
    (acc, curr) => acc + (curr?.priceUSD || 0),
    0,
  );
  const formattedTotalPrice = Number(totalPriceUSD.toFixed(2)).toLocaleString('en-US', {
    minimumFractionDigits: totalPriceUSD % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });

  useEffect(() => {
    setStep(initialStep);
  }, [initialStep]);

  useEffect(() => {
    if (persistedShareCode) {
      setRemoteShareCode(persistedShareCode);
      setAiEvaluation(persistedAiEvaluation ?? null);
    } else if (persistedAiEvaluation) {
      setAiEvaluation(persistedAiEvaluation);
    }
  }, [persistedAiEvaluation, persistedShareCode]);

  useEffect(() => {
    if (
      step !== 'summary' ||
      typeof targetBudgetUsd !== 'number' ||
      targetBudgetUsd <= 0 ||
      aiEvaluation ||
      persistedAiEvaluation ||
      remoteShareCode ||
      persistedShareCode ||
      installedCount === 0
    ) {
      return;
    }

    const wizardBuildKey = `${targetBudgetUsd}:${categoriesOrder
      .map((cat) => build[cat]?.id ?? '')
      .join('|')}`;
    if (autoEvaluatedWizardRef.current === wizardBuildKey) return;
    autoEvaluatedWizardRef.current = wizardBuildKey;

    const seq = ++wizardEvalSeqRef.current;
    setIsAiLoading(true);
    hardwareApiClient
      .evaluateBuildWithAi(build, {
        name: buildName,
        includeAssemblyService,
        targetBudgetUsd,
      })
      .then((evaluated) => {
        if (!isMountedRef.current || seq !== wizardEvalSeqRef.current) return;
        setAiEvaluation(evaluated);
        onUpdateAiEvaluation?.(evaluated);
      })
      .catch(() => {
        if (seq === wizardEvalSeqRef.current) {
          autoEvaluatedWizardRef.current = null;
        }
      })
      .finally(() => {
        if (isMountedRef.current && seq === wizardEvalSeqRef.current) {
          setIsAiLoading(false);
        }
      });
  }, [
    step,
    targetBudgetUsd,
    aiEvaluation,
    persistedAiEvaluation,
    remoteShareCode,
    persistedShareCode,
    installedCount,
    build,
    buildName,
    includeAssemblyService,
  ]);

  useEffect(() => {
    let active = true;

    hardwareApiClient
      .validateBuild(build)
      .then((validated) => {
        if (active) setRemoteReport(validated);
      })
      .catch(() => {
        if (active) setRemoteReport(null);
      });

    return () => {
      active = false;
    };
  }, [build]);

  const openCategorySelect = (category: ComponentCategory) => {
    setOpenCategory(category);
    soundEffects.playClick();
    setTimeout(() => {
      const el = document.getElementById(`builder-select-${category}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleShareBuild = async () => {
    if (isAiLoading) return;
    soundEffects.playClick();
    setIsAiLoading(true);

    try {
      if (remoteShareCode) {
        const updated = await hardwareApiClient.updateSharedBuild(remoteShareCode, {
          build,
          name: buildName,
          includeAssemblyService,
          ...(targetBudgetUsd !== null ? { targetBudgetUsd } : {}),
        });
        if (updated.aiEvaluation) setAiEvaluation(updated.aiEvaluation);
        onPersistSharedBuild?.(
          remoteShareCode,
          updated.aiEvaluation ?? aiEvaluation,
          buildName,
          includeAssemblyService,
        );
        soundEffects.playSuccessChime();
        recentBuildsStorage.recordBuild({
          shareCode: remoteShareCode,
          name: buildName,
          totalPriceUsd: totalPriceUSD + (includeAssemblyService ? 10 : 0),
          itemCount: installedCount,
        });
      } else {
        const { shareCode, aiEvaluation: savedEval } = await hardwareApiClient.shareBuild(build, {
          name: buildName,
          includeAssemblyService,
          ...(targetBudgetUsd !== null ? { targetBudgetUsd } : {}),
        });
        setRemoteShareCode(shareCode);
        if (savedEval) setAiEvaluation(savedEval);
        onPersistSharedBuild?.(shareCode, savedEval, buildName, includeAssemblyService);

        if (shareCode) {
          recentBuildsStorage.recordBuild({
            shareCode,
            name: buildName,
            totalPriceUsd: totalPriceUSD + (includeAssemblyService ? 10 : 0),
            itemCount: installedCount,
          });
        }

        if (shareCode && typeof window !== 'undefined') {
          const shareUrl = `${window.location.origin}/list/${shareCode}`;
          window.history.replaceState({}, '', `/list/${shareCode}`);
          await navigator.clipboard?.writeText(shareUrl);
        }
        soundEffects.playSuccessChime();
      }
    } catch {
      // Fallback to local summary view when Worker is offline
    } finally {
      setIsAiLoading(false);
      setStep('summary');
      onNavigate('summary');
    }
  };

  const handleAutoFix = () => {
    if (build.cpu && build.motherboard && build.cpu.specs.socket !== build.motherboard.specs.socket) {
      const compatibleMb = viableCatalog.find(
        (c) => c.category === 'motherboard' && c.specs.socket === build.cpu?.specs.socket,
      );
      if (compatibleMb) onSelectComponent(compatibleMb);
    }
    if (build.motherboard && build.ram && build.motherboard.specs.ramType !== build.ram.specs.ramType) {
      const compatibleRam = viableCatalog.find(
        (c) => c.category === 'ram' && c.specs.ramType === build.motherboard?.specs.ramType,
      );
      if (compatibleRam) onSelectComponent(compatibleRam);
    }
    if (build.psu && (build.psu.specs.wattage ?? 500) < report.estimatedWattage) {
      const safePsu = viableCatalog.find(
        (c) => c.category === 'psu' && (c.specs.wattage ?? 0) >= 750,
      );
      if (safePsu) onSelectComponent(safePsu);
    }
    soundEffects.playSuccessChime();
  };

  const handleSelectRecentBuild = async (code: string) => {
    if (onLoadSharedBuild) {
      onLoadSharedBuild(code);
      return;
    }
    try {
      const remoteData = await hardwareApiClient.fetchSharedBuild(code);
      setRemoteShareCode(code);
      if (remoteData.aiEvaluation) setAiEvaluation(remoteData.aiEvaluation);
      if (remoteData.name) onUpdateBuildName?.(remoteData.name);
      if (typeof remoteData.includeAssemblyService === 'boolean') {
        onUpdateIncludeAssemblyService?.(remoteData.includeAssemblyService);
      }
      onPersistSharedBuild?.(
        code,
        remoteData.aiEvaluation ?? null,
        remoteData.name,
        remoteData.includeAssemblyService,
      );
      setStep('summary');
      onNavigate('summary');
    } catch {}
  };

  if (step === 'summary') {
    return (
      <SummaryPage
        build={build}
        catalog={catalog}
        aiEvaluation={aiEvaluation}
        isAiLoading={isAiLoading}
        shareCode={remoteShareCode}
        buildName={buildName}
        onUpdateBuildName={onUpdateBuildName}
        includeAssemblyService={includeAssemblyService}
        onUpdateIncludeAssemblyService={onUpdateIncludeAssemblyService}
        targetBudgetUsd={targetBudgetUsd}
        onPersistSharedBuild={(code, savedEval, name, assembly, overrideBuild) => {
          setRemoteShareCode(code);
          if (savedEval !== undefined) setAiEvaluation(savedEval);
          onPersistSharedBuild?.(code, savedEval, name, assembly, overrideBuild);
        }}
        onAiEvaluationUpdated={(updatedEval) => {
          setAiEvaluation(updatedEval);
          onUpdateAiEvaluation?.(updatedEval);
        }}
        onSelectComponent={(component, options) => {
          onSelectComponent(component, options);
        }}
        onRemoveComponent={(category, options) => {
          onRemoveComponent(category, options);
        }}
        onNavigate={onNavigate}
        onEditCategory={(cat) => {
          setStep('select');
          openCategorySelect(cat);
        }}
        onBackToBuilder={() => {
          setStep('select');
          onNavigate('builder');
        }}
        onBackToWizard={onBackToWizard}
        onLoadSharedBuild={handleSelectRecentBuild}
      />
    );
  }

  return (
    <div className="relative isolate min-h-[calc(100vh-64px)] overflow-x-clip bg-[#090d0b] pb-28 pt-5 text-[#f2f6f0] sm:pt-7 md:pb-10">
      <style>{`
        @keyframes builder-rise {
          from { opacity: 0; transform: translateY(9px) scale(.992); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes builder-pulse {
          0%, 100% { opacity: .55; transform: scale(.96); }
          50% { opacity: 1; transform: scale(1.04); }
        }
        .builder-rise { animation: builder-rise .24s cubic-bezier(.2,.75,.25,1) both; transform-origin: top center; }
        .builder-card { transition: border-color .2s ease, box-shadow .2s ease, background-color .2s ease; }
        .builder-option { transition: background-color .16s ease, opacity .16s ease; }
        .builder-primary { transition: transform .18s ease, box-shadow .18s ease, filter .18s ease; }
        .builder-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 12px 28px rgba(132,204,22,.2); }
        .builder-primary:active:not(:disabled) { transform: translateY(0) scale(.985); }
        .builder-orb { animation: builder-pulse 5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .builder-rise, .builder-orb { animation: none !important; }
          .builder-card, .builder-option, .builder-primary { transition: none !important; }
        }
      `}</style>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="builder-orb absolute -right-40 -top-44 h-[28rem] w-[28rem] rounded-full bg-lime-400/[0.075] blur-[110px]" />
        <div className="absolute -bottom-52 -left-40 h-[26rem] w-[26rem] rounded-full bg-emerald-500/[0.045] blur-[110px]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(9,13,11,.15)_0%,rgba(9,13,11,.76)_100%)]" />
      </div>

      {isAiLoading && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#050806]/85 p-5 text-center backdrop-blur-xl">
          <div className="builder-rise w-full max-w-md rounded-3xl border border-lime-300/20 bg-[#111813] p-7 shadow-[0_30px_100px_rgba(0,0,0,.65)] sm:p-9">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-lime-300/20 bg-lime-300/[0.08]">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-lime-300 border-t-transparent" />
            </div>
            <div className="mt-5 space-y-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-lime-300">
                {remoteShareCode ? 'Actualizando ensamble' : 'Procesando ensamble'} · Mundo IRE IA
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-white sm:text-xl">
                {remoteShareCode
                  ? 'Actualizando componentes y auditoría...'
                  : 'Preparando tu configuración...'}
              </h2>
              <p className="text-xs leading-relaxed text-[#97a398] sm:text-sm">
                {remoteShareCode
                  ? 'Estamos recalculando la compatibilidad y actualizando el reporte técnico de tu ensamble.'
                  : 'Estamos revisando compatibilidad, rendimiento y guardando tu configuración.'}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10 mx-auto w-full max-w-[1480px] px-4 sm:px-6 xl:px-10">
        <header className="mb-6 flex flex-col gap-4 border-b border-white/[0.08] pb-5 sm:mb-7 sm:flex-row sm:items-center sm:justify-between sm:pb-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.035] sm:h-14 sm:w-[4.5rem]">
              <img
                src="/assets/builder/logo-mundo-ire.png"
                alt="Mundo IRE"
                className="h-full w-full object-contain p-1 drop-shadow-[0_3px_12px_rgba(163,230,53,.18)]"
              />
            </div>
            <div className="min-w-0">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-lime-300 sm:text-[10px]">
                  Armador Mundo IRE
                </span>
                <span className="h-1 w-1 rounded-full bg-white/25" />
                <span className="text-[10px] text-[#8d9a8e]">{installedCount} de 8 componentes</span>
              </div>
              <h1 className="truncate text-xl font-semibold tracking-tight text-white sm:text-2xl lg:text-[1.75rem]">
                Configurá tu PC ideal
              </h1>
              <p className="mt-1 hidden text-xs text-[#91a093] sm:block">
                Elegí tus componentes y comprobá su compatibilidad en cada paso.
              </p>
            </div>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto sm:shrink-0">
            <button
              type="button"
              onClick={() => {
                onNavigate('guide');
                soundEffects.playClick();
              }}
              className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 text-[11px] font-medium text-[#d8e1d6] transition-colors hover:border-lime-300/25 hover:bg-lime-300/[0.06] hover:text-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300/60 sm:flex-none"
            >
              <svg className="h-4 w-4 text-lime-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253z" />
              </svg>
              Guía de ensamble
            </button>
            {installedCount > 0 && onClearBuild && (
              <button
                type="button"
                onClick={() => {
                  onClearBuild();
                  soundEffects.playClick();
                }}
                className="min-h-10 rounded-xl border border-white/10 px-3.5 text-[11px] font-medium text-[#96a196] transition-colors hover:border-red-400/25 hover:bg-red-400/[0.07] hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300/50"
              >
                Reiniciar
              </button>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-6">
          <section className="relative z-20 min-w-0 rounded-3xl border border-white/[0.085] bg-[#101713]/90 p-3.5 shadow-[0_22px_70px_rgba(0,0,0,.32)] backdrop-blur-xl sm:p-5 lg:p-6">
            <div
              aria-live="polite"
              className={`mb-5 flex flex-col gap-3 rounded-2xl border px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 ${
                report.hasErrors
                  ? 'border-red-400/25 bg-red-400/[0.07]'
                  : report.hasWarnings
                    ? 'border-amber-300/20 bg-amber-300/[0.055]'
                    : 'border-lime-300/15 bg-lime-300/[0.045]'
              }`}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                    report.hasErrors
                      ? 'bg-red-400/15 text-red-300'
                      : report.hasWarnings
                        ? 'bg-amber-300/15 text-amber-200'
                        : 'bg-lime-300/15 text-lime-200'
                  }`}
                >
                  {report.hasErrors ? (
                    <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  ) : (
                    <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#e4ece2]">
                    {report.hasErrors ? 'Hay incompatibilidades' : report.hasWarnings ? 'Revisá algunas advertencias' : 'Compatibilidad del ensamble'}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-[#9aa79a] sm:text-[11px]">
                    {report.hasErrors || report.hasWarnings
                      ? report.issues[0]?.message ?? 'Revisá los componentes seleccionados.'
                      : 'Los componentes seleccionados no presentan conflictos.'}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
                {report.hasErrors && (
                  <button
                    type="button"
                    onClick={handleAutoFix}
                    className="rounded-lg border border-red-300/20 bg-red-300/[0.08] px-3 py-1.5 text-[10px] font-semibold text-red-200 transition-colors hover:bg-red-300/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300/50"
                  >
                    Auto-corregir
                  </button>
                )}
                <span className="rounded-lg border border-white/[0.08] bg-black/20 px-2.5 py-1.5 font-mono text-[10px] tabular-nums text-[#b6c2b5]">
                  ~{report.estimatedWattage} W
                </span>
              </div>
            </div>

            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-white sm:text-base">Componentes</h2>
                <p className="mt-0.5 text-[10px] text-[#849185] sm:text-[11px]">
                  Seleccioná una opción por categoría.
                </p>
              </div>
              <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.14em] text-[#728074]">
                01 — 08
              </span>
            </div>

            <div className="grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2 md:gap-y-5">
              {categoriesOrder.map((catKey, index) => {
                const categoryItems = viableCatalog.filter((component) => component.category === catKey);
                return (
                  <ComponentSelect
                    key={catKey}
                    category={catKey}
                    stepNumber={index + 1}
                    selectedItem={build[catKey]}
                    items={categoryItems}
                    viableCatalog={viableCatalog}
                    build={build}
                    isOpen={openCategory === catKey}
                    onToggle={() => setOpenCategory((previous) => (previous === catKey ? null : catKey))}
                    onClose={() => setOpenCategory((previous) => (previous === catKey ? null : previous))}
                    onSelect={(component) => onSelectComponent(component)}
                    onRemove={() => onRemoveComponent(catKey)}
                    onJumpToCategory={(targetCat) => openCategorySelect(targetCat)}
                  />
                );
              })}
            </div>

            <div className="mt-6 flex flex-col gap-4 border-t border-white/[0.08] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <span className="block font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-[#859184]">
                  Total estimado
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono text-2xl font-semibold tracking-tight text-lime-300 tabular-nums sm:text-[1.75rem]">
                    ${formattedTotalPrice}
                  </span>
                  <span className="text-[10px] text-[#89968a]">USD</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleShareBuild}
                disabled={installedCount === 0 || isAiLoading}
                className="builder-primary inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#c2f56c] to-[#83c51b] px-5 text-[11px] font-bold text-[#10180a] shadow-[0_8px_24px_rgba(132,204,22,.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101713] disabled:cursor-not-allowed disabled:opacity-35 sm:w-auto sm:min-w-[190px]"
              >
                {remoteShareCode ? 'Actualizar resumen' : 'Revisar y cotizar'}
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </section>

          <aside className="order-first min-w-0 xl:sticky xl:top-24 xl:order-none">
            <div className="builder-card rounded-3xl border border-white/[0.09] bg-[#101713]/90 p-4 shadow-[0_22px_60px_rgba(0,0,0,.28)] backdrop-blur-xl sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.17em] text-[#94a092]">
                  Progreso del armado
                </span>
                <span className="font-mono text-[11px] font-semibold tabular-nums text-lime-300">
                  {buildProgress}%
                </span>
              </div>

              <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <span className="font-mono text-4xl font-semibold leading-none tracking-tight text-white tabular-nums">
                    {installedCount}<span className="ml-1 text-xl text-[#788579]">/ 8</span>
                  </span>
                  <p className="mt-1.5 text-[10px] text-[#91a092]">componentes elegidos</p>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2 text-right">
                  <span className="block font-mono text-[9px] uppercase tracking-wider text-[#788579]">Consumo estimado</span>
                  <span className="mt-0.5 block font-mono text-sm font-semibold tabular-nums text-[#dce6da]">{report.estimatedWattage} W</span>
                </div>
              </div>

              <div
                className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.07]"
                role="progressbar"
                aria-label="Progreso del armado"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={buildProgress}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#65a30d] via-[#84cc16] to-[#bef264] transition-[width] duration-700 ease-out"
                  style={{ width: `${buildProgress}%` }}
                />
              </div>

              <div className="mt-4 grid grid-cols-8 gap-1.5" aria-label={`${installedCount} de 8 categorías completas`}>
                {categoriesOrder.map((category) => (
                  <span
                    key={category}
                    title={CATEGORY_INFO[category].name}
                    className={`h-1.5 rounded-full transition-colors duration-300 ${
                      build[category] ? 'bg-lime-300' : 'bg-white/[0.09]'
                    }`}
                  />
                ))}
              </div>

              <div className="mt-5 border-t border-white/[0.08] pt-4">
                {nextPendingCategory ? (
                  <>
                    <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-[#7f8c80]">Siguiente paso</span>
                    <h3 className="mt-1 text-sm font-semibold text-white">
                      {CATEGORY_INFO[nextPendingCategory].name}
                    </h3>
                    <p className="mt-1 text-[10px] leading-relaxed text-[#8f9c90]">
                      {CATEGORY_INFO[nextPendingCategory].description}
                    </p>
                    <button
                      type="button"
                      onClick={() => openCategorySelect(nextPendingCategory)}
                      className="builder-primary mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-lime-300 px-4 text-[10px] font-bold text-[#10180a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101713]"
                    >
                      Elegir {CATEGORY_INFO[nextPendingCategory].shortName}
                      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-lime-300">Listo para revisar</span>
                    <h3 className="mt-1 text-sm font-semibold text-white">¡Ensamble completo!</h3>
                    <p className="mt-1 text-[10px] leading-relaxed text-[#8f9c90]">
                      Ya podés revisar el rendimiento y generar la cotización de tu PC.
                    </p>
                    <button
                      type="button"
                      onClick={handleShareBuild}
                      disabled={isAiLoading}
                      className="builder-primary mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-lime-300 px-4 text-[10px] font-bold text-[#10180a] disabled:opacity-40"
                    >
                      Revisar mi ensamble
                      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>

        <div className="mt-6">
          <RecentBuildsDropdown
            currentShareCode={remoteShareCode}
            onSelectShareCode={handleSelectRecentBuild}
          />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.09] bg-[#090e0b]/95 px-4 pb-3 pt-3 backdrop-blur-2xl md:hidden">
        <div className="mx-auto flex max-w-[1480px] items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between gap-2 font-mono text-[9px] text-[#91a092]">
              <span>{installedCount} de 8 componentes</span>
              <span className="truncate font-semibold tabular-nums text-lime-300">${formattedTotalPrice} USD</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.09]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#65a30d] to-[#bef264] transition-[width] duration-700"
                style={{ width: `${buildProgress}%` }}
              />
            </div>
          </div>
          {nextPendingCategory ? (
            <button
              type="button"
              onClick={() => openCategorySelect(nextPendingCategory)}
              className="builder-primary min-h-10 shrink-0 rounded-xl bg-lime-300 px-3.5 text-[10px] font-bold text-[#10180a]"
            >
              Elegir {CATEGORY_INFO[nextPendingCategory].shortName}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleShareBuild}
              disabled={isAiLoading}
              className="builder-primary min-h-10 shrink-0 rounded-xl bg-lime-300 px-4 text-[10px] font-bold text-[#10180a] disabled:opacity-40"
            >
              Revisar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
