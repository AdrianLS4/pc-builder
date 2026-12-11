import React, { useState, useEffect, useRef } from 'react';
import {
  ActivePage,
  AiBuildEvaluation,
  BuildConfiguration,
  ComponentCategory,
  ComponentItem,
} from '../../types/pcBuilder';
import { COMPONENTS_CATALOG } from '../../data/componentsData';
import { filterViableCatalog } from '../../utils/compatibilityEngine';
import {
  REQUIRED_BUILDER_CATEGORIES,
  getMissingRequiredCategories,
  isCategoryRequired,
} from '../../utils/builderValidation';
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
  onNavigate,
  initialStep = 'select',
  onBackToWizard,
  onLoadSharedBuild,
}) => {
  const [step, setStep] = useState<'select' | 'summary'>(initialStep);
  const [openCategory, setOpenCategory] = useState<ComponentCategory | null>(null);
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

  const installedCount = Object.values(build).filter(Boolean).length;
  const missingRequiredCategories = getMissingRequiredCategories(build);
  const selectedRequiredCount =
    REQUIRED_BUILDER_CATEGORIES.length - missingRequiredCategories.length;
  const canReviewBuild = missingRequiredCategories.length === 0;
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

  const openCategorySelect = (category: ComponentCategory) => {
    setOpenCategory(category);
    soundEffects.playClick();
    setTimeout(() => {
      const el = document.getElementById(`builder-select-${category}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleShareBuild = async () => {
    if (!canReviewBuild || isAiLoading) return;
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
    <div className="relative isolate min-h-[calc(100vh-64px)] overflow-x-clip bg-[#090d0b] pb-10 pt-5 text-[#f2f6f0] sm:pt-7">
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
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-white sm:text-base">Componentes</h1>
            <p className="mt-0.5 text-[10px] text-[#849185] sm:text-[11px]">
              Seleccioná los componentes obligatorios (*). La tarjeta gráfica es opcional.
            </p>
          </div>
          <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.14em] text-[#728074]">
            {selectedRequiredCount}/{REQUIRED_BUILDER_CATEGORIES.length} obligatorios
          </span>
        </div>

        <div className="relative z-20 grid grid-cols-1 gap-x-4 gap-y-4 md:grid-cols-2 md:gap-y-5">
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
                isRequired={isCategoryRequired(catKey)}
                onToggle={() => setOpenCategory((previous) => (previous === catKey ? null : catKey))}
                onClose={() => setOpenCategory((previous) => (previous === catKey ? null : previous))}
                onSelect={(component) => onSelectComponent(component)}
                onRemove={() => onRemoveComponent(catKey)}
                onJumpToCategory={(targetCat) => openCategorySelect(targetCat)}
              />
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-2 items-stretch gap-3 border-t border-white/[0.08] pt-5 sm:gap-4">
          <div className="flex min-h-[64px] min-w-0 flex-col justify-center rounded-2xl border border-white/[0.09] bg-[#111713]/90 px-3.5 py-2.5 sm:min-h-[72px] sm:px-5 sm:py-3">
            <span className="block truncate font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-[#859184]">
              Total estimado
            </span>
            <div className="mt-0.5 flex min-w-0 items-baseline gap-1.5">
              <span className="truncate font-mono text-lg font-semibold tracking-tight text-lime-300 tabular-nums sm:text-2xl">
                ${formattedTotalPrice}
              </span>
              <span className="shrink-0 text-[10px] text-[#89968a]">USD</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShareBuild}
            disabled={!canReviewBuild || isAiLoading}
            className="builder-primary inline-flex min-h-[64px] w-full flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-[#c2f56c] to-[#83c51b] px-3 py-2 text-center text-[#10180a] shadow-[0_8px_24px_rgba(132,204,22,.15)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090d0b] disabled:cursor-not-allowed disabled:opacity-35 sm:min-h-[72px] sm:px-5"
          >
            <span className="inline-flex items-center justify-center gap-1.5 text-[11px] font-bold sm:gap-2 sm:text-xs">
              <span>{remoteShareCode ? 'Actualizar resumen' : 'Revisar y cotizar'}</span>
              <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
              </svg>
            </span>
            {!canReviewBuild && (
              <span className="mt-0.5 font-mono text-[9px] font-semibold text-[#10180a]/80">
                {missingRequiredCategories.length === 1
                  ? 'Falta 1 obligatorio'
                  : `Faltan ${missingRequiredCategories.length} obligatorios`}
              </span>
            )}
          </button>
        </div>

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
