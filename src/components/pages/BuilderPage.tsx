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
  combineCompatibilityReports,
  filterViableCatalog,
} from '../../utils/compatibilityEngine';
import { SummaryPage } from './SummaryPage';
import { ComponentSelect } from '../builder/ComponentSelect';
import { AnnotationText } from '../annotation-text';
import { soundEffects } from '../../utils/soundEffects';
import { hardwareApiClient } from '../../services/hardwareApi';
import { RecentBuildsDropdown } from '../common/RecentBuildsDropdown';
import { recentBuildsStorage } from '../../utils/recentBuildsStorage';
import { useNotifications } from '../../context/NotificationContext';
import { useLoadingOverlay } from '../../context/LoadingOverlayContext';

const inFlightBuildEvaluations = new Map<string, Promise<AiBuildEvaluation>>();
import {
  REQUIRED_BUILDER_CATEGORIES,
  getMissingRequiredCategories,
  isCategoryRequired,
  cpuNeedsDedicatedGpu,
} from '../../utils/builderValidation';

interface BuilderPageProps {
  build: BuildConfiguration;
  catalog?: ComponentItem[];
  catalogError?: string | null;
  catalogLoading?: boolean;
  onRetryCatalog?: () => void;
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
  catalogError = null,
  catalogLoading = false,
  onRetryCatalog,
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
  const [remoteReport, setRemoteReport] = useState<{ buildKey: string; report: CompatibilityReport } | null>(null);
  const [remoteShareCode, setRemoteShareCode] = useState<string | null>(persistedShareCode);
  const { notify } = useNotifications();
  const { runWithLoader } = useLoadingOverlay();
  const [aiEvaluation, setAiEvaluation] = useState<AiBuildEvaluation | null>(persistedAiEvaluation);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);

  // Proteger contra recarga accidental mientras se genera el resumen IA
  useEffect(() => {
    if (!isAiLoading || typeof window === 'undefined') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isAiLoading]);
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
  const buildKey = categoriesOrder.map((category) => {
    const item = build[category];
    return `${category}:${item?.id ?? ''}:${item?.name ?? ''}:${item?.specs.hasIntegratedGraphics ?? ''}`;
  }).join('|');
  const report = combineCompatibilityReports(localReport, remoteReport?.buildKey === buildKey ? remoteReport.report : null);
  const installedCount = Object.values(build).filter(Boolean).length;
  const missingRequiredCategories = getMissingRequiredCategories(build);
  const canReviewBuild = missingRequiredCategories.length === 0;
  const requiredCount = REQUIRED_BUILDER_CATEGORIES.length + (cpuNeedsDedicatedGpu(build) ? 1 : 0);
  const selectedRequiredCount = requiredCount - missingRequiredCategories.length;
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
    const existingPromise = inFlightBuildEvaluations.get(wizardBuildKey);
    if (!existingPromise && autoEvaluatedWizardRef.current === wizardBuildKey) return;
    autoEvaluatedWizardRef.current = wizardBuildKey;

    const seq = ++wizardEvalSeqRef.current;
    setIsAiLoading(true);

    const evalPromise =
      existingPromise ??
      hardwareApiClient.evaluateBuildWithAi(build, {
        name: buildName,
        includeAssemblyService,
        targetBudgetUsd,
      });

    if (!existingPromise) {
      inFlightBuildEvaluations.set(wizardBuildKey, evalPromise);
      evalPromise.finally(() => {
        if (inFlightBuildEvaluations.get(wizardBuildKey) === evalPromise) {
          inFlightBuildEvaluations.delete(wizardBuildKey);
        }
      });
    }

    evalPromise
      .then((evaluated) => {
        // Persistir siempre en borrador local aunque el usuario haya navegado atrás
        recentBuildsStorage.saveDraft({
          build,
          buildName,
          includeAssemblyService,
          sharedCode: remoteShareCode ?? persistedShareCode ?? null,
          sharedAiEvaluation: evaluated,
          targetBudgetUsd,
        });

        if (!isMountedRef.current || seq !== wizardEvalSeqRef.current) {
          notify({
            role: 'builder',
            variant: 'info',
            title: 'Resumen IA listo',
            description: 'Guardamos tu evaluación. Podés volver al resumen cuando quieras.',
          });
          return;
        }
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
    const requestedBuildKey = buildKey;

    hardwareApiClient
      .validateBuild(build)
      .then((validated) => {
        if (active) setRemoteReport({ buildKey: requestedBuildKey, report: validated });
      })
      .catch(() => {
        if (active) setRemoteReport(null);
      });

    return () => {
      active = false;
    };
  }, [build, buildKey]);

  const openCategorySelect = (category: ComponentCategory) => {
    setOpenCategory(category);
    soundEffects.playClick();
    setTimeout(() => {
      const el = document.getElementById(`builder-select-${category}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const goToWizard = () => {
    onNavigate('wizard');
    soundEffects.playClick();
  };

  const handleShareBuild = async () => {
    if (!canReviewBuild || isAiLoading) return;
    soundEffects.playClick();
    setIsAiLoading(true);

    try {
      await runWithLoader(
        async () => {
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
        },
        {
          label: 'Generando tu resumen de ensamble...',
          minDurationMs: 1350,
        },
      );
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
      />
    );
  }

  return (
    <div className="relative isolate min-h-[calc(100vh-64px)] overflow-x-clip bg-transparent pb-10 pt-5 text-[#f2f6f0] sm:pt-7">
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
        {(catalogError || catalogLoading) && (
          <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/25 bg-[#202020]/95 px-4 py-3 text-xs text-amber-100">
            <span>
              {catalogLoading
                ? 'Cargando componentes del backend...'
                : `No se pudo cargar el catálogo del backend. Se muestran datos locales. ${catalogError}`}
            </span>
            {catalogError && !catalogLoading && onRetryCatalog && (
              <button type="button" onClick={onRetryCatalog} className="rounded-lg border border-amber-300/35 px-3 py-1.5 font-semibold hover:bg-amber-300/10">
                Reintentar
              </button>
            )}
          </div>
        )}
        <header className="mb-6 hidden flex-col gap-4 border-b border-white/[0.08] pb-5 md:flex md:flex-row md:items-center md:justify-between md:pb-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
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

          <div className="flex w-full flex-wrap items-center gap-4 sm:w-auto sm:shrink-0">
            <div className="wizard-callout text-[13px] text-[#dce4cf] lg:text-[15px]">
              <span>¿Sin experiencia?</span>
              <button
                type="button"
                onClick={goToWizard}
                aria-label="¿Sin experiencia? Asistente guiado"
                className="wizard-link-word rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#121212]"
              >
                <AnnotationText
                  type="underline"
                  color="#d5f566"
                  delay={0.25}
                  duration={0.55}
                  strokeWidth={2.2}
                >
                  Asistente guiado
                </AnnotationText>
              </button>
            </div>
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

        <section className="relative z-20 mx-auto w-full max-w-[1100px] rounded-3xl bg-[#181818]/60 p-3.5 sm:p-5 lg:p-6">
            <div className="wizard-callout mb-5 w-full text-sm text-[#dce4cf] md:hidden">
              <span>¿No sabés qué elegir?</span>
              <button
                type="button"
                onClick={goToWizard}
                aria-label="¿No sabés qué elegir? Usá el asistente guiado"
                className="wizard-link-word rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#181818]"
              >
                <AnnotationText
                  type="underline"
                  color="#bef264"
                  delay={0.25}
                  duration={0.55}
                  strokeWidth={2.2}
                >
                  Usá el asistente guiado
                </AnnotationText>
              </button>
            </div>
            <div
              aria-live="polite"
              className={`mb-5 hidden flex-col gap-3 rounded-2xl border px-3.5 py-3 md:flex md:flex-row md:items-center md:justify-between md:px-4 ${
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
                <p className="mt-0.5 text-[10px] text-[#b9c5b9] md:hidden">
                  Seleccioná los componentes obligatorios (*). La tarjeta gráfica es obligatoria si el video integrado no está confirmado.
                </p>
                <p className="mt-0.5 hidden text-[11px] text-[#b9c5b9] md:block">
                  Seleccioná una opción por categoría.
                </p>
              </div>
              <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.14em] text-[#b9c5b9]">
                <span className="md:hidden">{selectedRequiredCount}/{requiredCount} obligatorios</span>
                <span className="hidden md:inline">01 — 08</span>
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
                    isRequired={isCategoryRequired(catKey) || (catKey === 'gpu' && cpuNeedsDedicatedGpu(build))}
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

            <div className="mt-6 grid grid-cols-2 items-stretch gap-3 border-t border-white/[0.08] pt-5 sm:gap-4 md:flex md:items-center md:justify-between">
              <div className="flex min-w-0 flex-col justify-center rounded-2xl border border-white/[0.12] bg-black/35 px-3 py-2 md:block md:border-0 md:bg-transparent md:p-0">
                <span className="block font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-[#859184]">
                  Total estimado
                </span>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="truncate font-mono text-lg font-semibold tracking-tight text-lime-300 tabular-nums sm:text-2xl">
                    ${formattedTotalPrice}
                  </span>
                  <span className="text-[10px] text-[#89968a]">USD</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleShareBuild}
                disabled={!canReviewBuild || isAiLoading}
                className="builder-primary inline-flex min-h-[64px] w-full flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-[#c2f56c] to-[#83c51b] px-3 text-center text-[11px] font-bold text-[#10180a] shadow-[0_8px_24px_rgba(132,204,22,.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#202020] disabled:cursor-not-allowed disabled:opacity-35 md:min-h-11 md:w-auto md:min-w-[190px] md:flex-row md:rounded-xl md:px-5"
              >
                {remoteShareCode ? 'Actualizar resumen' : 'Revisar y cotizar'}
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
                </svg>
                {!canReviewBuild && (
                  <span className="font-mono text-[9px] font-semibold text-[#10180a]/80 md:hidden">
                    {missingRequiredCategories.length === 1
                      ? 'Falta 1 obligatorio'
                      : `Faltan ${missingRequiredCategories.length} obligatorios`}
                  </span>
                )}
              </button>
            </div>
        </section>

        <div className="mt-6">
          <RecentBuildsDropdown
            currentShareCode={remoteShareCode}
            onSelectShareCode={handleSelectRecentBuild}
          />
        </div>
      </div>

    </div>
  );
};
