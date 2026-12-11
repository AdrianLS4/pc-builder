import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ActivePage,
  AiBuildEvaluation,
  AiCatalogRecommendation,
  BuildConfiguration,
  ComponentCategory,
  ComponentItem,
} from '../../types/pcBuilder';
import { CATEGORY_INFO } from '../../data/componentsData';
import { evaluateCompatibility } from '../../utils/compatibilityEngine';
import { soundEffects } from '../../utils/soundEffects';
import { hardwareApiClient } from '../../services/hardwareApi';
import { RecentBuildsDropdown } from '../common/RecentBuildsDropdown';
import { recentBuildsStorage } from '../../utils/recentBuildsStorage';
import { buildSellerWhatsAppUrl } from '../../utils/whatsappShare';

function animateHeaderEl(
  el: HTMLElement | null,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation | null {
  if (!el || typeof el.animate !== 'function') return null;
  el.getAnimations().forEach((anim) => anim.cancel());
  return el.animate(keyframes, options);
}

function pulseActionButton(el: HTMLElement | null, scalePeak = 1.04) {
  if (!el || typeof el.animate !== 'function') return;
  el.getAnimations().forEach((anim) => anim.cancel());
  el.animate(
    [
      { transform: 'scale(1)' },
      { transform: `scale(${scalePeak})` },
      { transform: 'scale(1)' },
    ],
    { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  );
}

function animateItemCard(el: HTMLElement | null, liftY: number) {
  if (!el || typeof el.animate !== 'function') return;
  el.getAnimations().forEach((anim) => anim.cancel());
  el.animate(
    [{ transform: `translateY(${liftY}px)` }],
    { duration: 190, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
  );
}

interface ExpandedComponentImage {
  src: string;
  alt: string;
  categoryName: string;
  priceUsd?: number;
}

interface SummaryCategoryThumbProps {
  item: ComponentItem | null;
  categoryName: string;
  onExpand?: (image: ExpandedComponentImage) => void;
}

const SummaryCategoryThumb: React.FC<SummaryCategoryThumbProps> = ({
  item,
  categoryName,
  onExpand,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useLayoutEffect(() => {
    setImgFailed(false);
  }, [item?.id, item?.stillImage]);

  useLayoutEffect(() => {
    const el = thumbRef.current;
    if (!el || typeof el.animate !== 'function') return;
    el.getAnimations().forEach((anim) => anim.cancel());
    el.animate(
      [
        { opacity: 0, transform: 'scale(0.95)' },
        { opacity: 1, transform: 'scale(1)' },
      ],
      { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
    );
  }, [item?.id, item?.stillImage, imgFailed]);

  const handleThumbZoom = (scaleTarget: number) => {
    const img = imgRef.current;
    if (!img || typeof img.animate !== 'function') return;
    img.getAnimations().forEach((anim) => anim.cancel());
    img.animate(
      [{ transform: `scale(${scaleTarget})` }],
      { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
    );
  };

  const trimmedStillImage = item?.stillImage?.trim();
  const showImage = Boolean(trimmedStillImage) && !imgFailed;

  return (
    <div
      ref={thumbRef}
      onMouseEnter={() => handleThumbZoom(1.06)}
      onMouseLeave={() => handleThumbZoom(1)}
      className="relative w-full h-36 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-xl bg-[#161616] border border-[#2e2e2e] group-hover:border-[#3ecf8e]/45 shrink-0 flex items-center justify-center overflow-hidden"
      title={
        showImage
          ? `${item?.name} (Clic para ampliar)`
          : `Sin conexión de imagen (${categoryName})`
      }
    >
      {showImage && trimmedStillImage ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            soundEffects.playClick();
            onExpand?.({
              src: trimmedStillImage,
              alt: item?.name ?? categoryName,
              categoryName,
              priceUsd: item?.priceUSD,
            });
          }}
          aria-label={`Ampliar imagen de ${item?.name ?? categoryName}`}
          className="relative w-full h-full flex items-center justify-center cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3ecf8e]"
        >
          <img
            ref={imgRef}
            src={trimmedStillImage}
            alt={item?.name ?? categoryName}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain sm:object-cover p-2 sm:p-0"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(18,18,18,0) 55%, rgba(18,18,18,0.45) 100%)',
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 border border-white/15 text-[#fafafa]/90 flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M21 21l-4.35-4.35M11 8v6m-3-3h6m4 0a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </span>
        </button>
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#737373] bg-[#151515] px-2"
          aria-label="Sin conexión de imagen"
        >
          <div className="w-9 h-9 rounded-full bg-[#1e1e1e] border border-[#2a2a2a] flex items-center justify-center">
            <svg
              className="w-4 h-4 text-[#898989] shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.167a1 1 0 111.414 1.414m-1.414-1.414L3 3m8.293 8.293l1.414 1.414"
              />
            </svg>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#737373] leading-none">
            Sin conexión
          </span>
        </div>
      )}
    </div>
  );
};

interface SummaryPageProps {
  build: BuildConfiguration;
  catalog?: ComponentItem[];
  aiEvaluation?: AiBuildEvaluation | null;
  isAiLoading?: boolean;
  shareCode?: string | null;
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
  onAiEvaluationUpdated?: (evaluation: AiBuildEvaluation | null) => void;
  onSelectComponent?: (
    component: ComponentItem,
    options?: { preserveShare?: boolean },
  ) => void;
  onRemoveComponent?: (
    category: ComponentCategory,
    options?: { preserveShare?: boolean },
  ) => void;
  onNavigate?: (page: ActivePage) => void;
  onEditCategory: (category: ComponentCategory) => void;
  onBackToBuilder?: () => void;
  onBackToWizard?: () => void;
  onLoadSharedBuild?: (code: string) => void;
}

export const SummaryPage: React.FC<SummaryPageProps> = ({
  build,
  catalog = [],
  aiEvaluation = null,
  isAiLoading = false,
  shareCode = null,
  buildName: propBuildName = 'Mi Ensamble Personalizado',
  onUpdateBuildName,
  includeAssemblyService: propIncludeAssemblyService = false,
  onUpdateIncludeAssemblyService,
  targetBudgetUsd = null,
  onPersistSharedBuild,
  onAiEvaluationUpdated,
  onSelectComponent,
  onRemoveComponent,
  onNavigate,
  onEditCategory,
  onBackToBuilder,
  onBackToWizard,
  onLoadSharedBuild,
}) => {
  const [buildName, setBuildName] = useState<string>(propBuildName);
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [includeAssemblyService, setIncludeAssemblyService] = useState<boolean>(propIncludeAssemblyService);
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const [isAiOpen, setIsAiOpen] = useState<boolean>(true);
  const [liveAiEvaluation, setLiveAiEvaluation] = useState<AiBuildEvaluation | null>(aiEvaluation);
  const [isReevaluating, setIsReevaluating] = useState<boolean>(false);
  const [reevalError, setReevalError] = useState<string | null>(null);
  const [appliedSwaps, setAppliedSwaps] = useState<
    Record<string, { rec: AiCatalogRecommendation; previous: ComponentItem | null }>
  >({});
  const [isScoreTipOpen, setIsScoreTipOpen] = useState<boolean>(false);
  const [expandedImage, setExpandedImage] = useState<ExpandedComponentImage | null>(null);

  const reevalSeqRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);
  const prevExternalShareCodeRef = useRef<string | null>(shareCode);
  const lastSelfSharedCodeRef = useRef<string | null>(null);
  const scoreTooltipRef = useRef<HTMLDivElement | null>(null);
  const headerContainerRef = useRef<HTMLDivElement | null>(null);
  const statusDotRef = useRef<HTMLSpanElement | null>(null);
  const shareSpinnerRef = useRef<HTMLDivElement | null>(null);
  const lightboxCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!expandedImage) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExpandedImage(null);
      }
    };
    document.addEventListener('keydown', handleEsc);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleEsc);
    };
  }, [expandedImage]);

  useLayoutEffect(() => {
    if (!expandedImage) return;
    animateHeaderEl(
      lightboxCardRef.current,
      [
        { opacity: 0, transform: 'scale(0.94)' },
        { opacity: 1, transform: 'scale(1)' },
      ],
      { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
    );
  }, [expandedImage]);

  useLayoutEffect(() => {
    animateHeaderEl(
      headerContainerRef.current,
      [
        { opacity: 0, transform: 'translateY(-8px)' },
        { opacity: 1, transform: 'translateY(0px)' },
      ],
      { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
    );

    const dotAnim = animateHeaderEl(
      statusDotRef.current,
      [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0.4, transform: 'scale(0.82)' },
        { opacity: 1, transform: 'scale(1)' },
      ],
      { duration: 1700, iterations: Infinity, easing: 'ease-in-out' },
    );

    return () => {
      dotAnim?.cancel();
    };
  }, []);

  useLayoutEffect(() => {
    if (!isSharing) return;
    const spinAnim = animateHeaderEl(
      shareSpinnerRef.current,
      [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(360deg)' },
      ],
      { duration: 800, iterations: Infinity, easing: 'linear' },
    );
    return () => {
      spinAnim?.cancel();
    };
  }, [isSharing]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isScoreTipOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        scoreTooltipRef.current &&
        !scoreTooltipRef.current.contains(event.target as Node)
      ) {
        setIsScoreTipOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsScoreTipOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isScoreTipOpen]);

  useEffect(() => {
    setLiveAiEvaluation(aiEvaluation);
  }, [aiEvaluation]);

  useEffect(() => {
    if (
      shareCode &&
      shareCode !== prevExternalShareCodeRef.current &&
      shareCode !== lastSelfSharedCodeRef.current
    ) {
      setAppliedSwaps({});
      setReevalError(null);
    }
    if (shareCode) {
      prevExternalShareCodeRef.current = shareCode;
    }
  }, [shareCode]);

  const activeAiEvaluation = liveAiEvaluation ?? aiEvaluation;
  const showAiSkeleton = isAiLoading || isReevaluating;

  const scoreParaEl10 = useMemo(() => {
    if (!activeAiEvaluation) return null;
    if (activeAiEvaluation.parael10?.recomendacion?.trim()) {
      return activeAiEvaluation.parael10;
    }
    if (activeAiEvaluation.scoreOutOf10 >= 10) {
      return {
        necesario: false,
        recomendacion: '¡Tu ensamble ya alcanzó el 10/10! Está completamente optimizado.',
      };
    }
    const topRec = activeAiEvaluation.catalogRecommendations[0];
    if (topRec) {
      return {
        necesario: true,
        recomendacion: `Para llevarlo a 10/10: cambiá ${CATEGORY_INFO[topRec.category]?.shortName ?? topRec.category} por ${topRec.recommendedComponentName}. ${topRec.reason}`,
      };
    }
    return activeAiEvaluation.bottleneckAnalysis
      ? {
          necesario: true,
          recomendacion: activeAiEvaluation.bottleneckAnalysis,
        }
      : null;
  }, [activeAiEvaluation]);

  const mergedCatalogRecommendations = useMemo<AiCatalogRecommendation[]>(() => {
    const seen = new Set<string>();
    const merged: AiCatalogRecommendation[] = [];

    Object.values(appliedSwaps).forEach(({ rec }) => {
      if (
        build[rec.category]?.id === rec.recommendedComponentId &&
        !seen.has(rec.recommendedComponentId)
      ) {
        seen.add(rec.recommendedComponentId);
        merged.push(rec);
      }
    });

    (activeAiEvaluation?.catalogRecommendations ?? []).forEach((rec) => {
      if (!seen.has(rec.recommendedComponentId)) {
        seen.add(rec.recommendedComponentId);
        merged.push(rec);
      }
    });

    return merged;
  }, [appliedSwaps, activeAiEvaluation, build]);

  const reevaluateBuild = async (nextBuild: BuildConfiguration) => {
    const seq = ++reevalSeqRef.current;
    setIsScoreTipOpen(false);
    setIsReevaluating(true);
    setReevalError(null);

    try {
      let freshEvaluation: AiBuildEvaluation | undefined;

      if (shareCode) {
        const updated = await hardwareApiClient.updateSharedBuild(shareCode, {
          build: nextBuild,
          name: buildName,
          includeAssemblyService,
          priceBuildEnsamble: includeAssemblyService ? 10 : null,
          ...(targetBudgetUsd !== null ? { targetBudgetUsd } : {}),
        });
        freshEvaluation = updated.aiEvaluation;
      }

      if (!freshEvaluation) {
        freshEvaluation = await hardwareApiClient.evaluateBuildWithAi(nextBuild, {
          name: buildName,
          includeAssemblyService,
          ...(targetBudgetUsd !== null ? { targetBudgetUsd } : {}),
        });
      }

      if (!isMountedRef.current || seq !== reevalSeqRef.current) return;

      setLiveAiEvaluation(freshEvaluation);
      if (shareCode) {
        onPersistSharedBuild?.(
          shareCode,
          freshEvaluation,
          buildName,
          includeAssemblyService,
          nextBuild,
        );
      } else {
        onAiEvaluationUpdated?.(freshEvaluation);
      }
      soundEffects.playSuccessChime();
    } catch (err) {
      if (!isMountedRef.current || seq !== reevalSeqRef.current) return;
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'No pudimos actualizar la valoración en tiempo real.';
      setReevalError(message);
    } finally {
      if (isMountedRef.current && seq === reevalSeqRef.current) {
        setIsReevaluating(false);
      }
    }
  };

  const handleApplyRecommendation = (
    rec: AiCatalogRecommendation,
    catalogMatch: ComponentItem,
  ) => {
    if (isReevaluating) return;
    const previous = build[rec.category] ?? null;
    const nextBuild: BuildConfiguration = {
      ...build,
      [rec.category]: catalogMatch,
    };

    setAppliedSwaps((prev) => ({
      ...prev,
      [rec.recommendedComponentId]: { rec, previous },
    }));
    setIsAiOpen(true);
    onSelectComponent?.(catalogMatch, { preserveShare: true });
    soundEffects.playClick();
    void reevaluateBuild(nextBuild);
  };

  const handleUndoRecommendation = (rec: AiCatalogRecommendation) => {
    if (isReevaluating) return;
    const entry = appliedSwaps[rec.recommendedComponentId];
    const previous = entry ? entry.previous : null;
    const nextBuild: BuildConfiguration = {
      ...build,
      [rec.category]: previous,
    };

    if (previous) {
      onSelectComponent?.(previous, { preserveShare: true });
    } else {
      onRemoveComponent?.(rec.category, { preserveShare: true });
    }
    setAppliedSwaps((prev) => {
      const updated = { ...prev };
      delete updated[rec.recommendedComponentId];
      return updated;
    });
    setIsAiOpen(true);
    soundEffects.playClick();
    void reevaluateBuild(nextBuild);
  };

  useEffect(() => {
    if (propBuildName) {
      setBuildName(propBuildName);
    }
  }, [propBuildName]);

  useEffect(() => {
    setIncludeAssemblyService(propIncludeAssemblyService);
  }, [propIncludeAssemblyService]);

  const report = evaluateCompatibility(build);
  const categories: ComponentCategory[] = [
    'case',
    'motherboard',
    'cpu',
    'cooler',
    'ram',
    'gpu',
    'storage',
    'psu',
  ];

  const subtotalUSD = categories.reduce((sum, cat) => {
    return sum + (build[cat]?.priceUSD || 0);
  }, 0);

  const assemblyFeeUSD = includeAssemblyService ? 10 : 0;
  const estimatedTaxUSD = Math.round(subtotalUSD * 0.00);
  const grandTotalUSD = subtotalUSD + assemblyFeeUSD + estimatedTaxUSD;

  const formatMoney = (usd: number) => {
    return `$ ${usd.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  };

  const handleFinishEditingName = async () => {
    setIsEditingName(false);
    const trimmed = buildName.trim() || 'Mi Ensamble Personalizado';
    setBuildName(trimmed);
    onUpdateBuildName?.(trimmed);

    if (shareCode) {
      try {
        await hardwareApiClient.updateSharedBuild(shareCode, {
          name: trimmed,
        });
      } catch (err) {
        console.error('Error al actualizar nombre del ensamble:', err);
      }
    }
  };

  const handleToggleAssembly = async (checked: boolean) => {
    setIncludeAssemblyService(checked);
    onUpdateIncludeAssemblyService?.(checked);

    if (shareCode) {
      try {
        await hardwareApiClient.updateSharedBuild(shareCode, {
          includeAssemblyService: checked,
          priceBuildEnsamble: checked ? 10 : null,
        });
      } catch (err) {
        console.error('Error al actualizar servicio de ensamble:', err);
      }
    }
  };

  const handleShareToWhatsApp = async () => {
    if (isSharing || typeof window === 'undefined') return;
    setIsSharing(true);
    soundEffects.playClick();

    // Open target tab synchronously inside click gesture so Safari / mobile browsers allow redirect after async save
    const waPopup = window.open('about:blank', '_blank');
    if (waPopup) {
      try {
        waPopup.document.write(
          '<!doctype html><html><body style="margin:0;background:#121212;color:#fafafa;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;"><div style="text-align:center;padding:24px;"><p style="color:#3ecf8e;font-size:12px;letter-spacing:.1em;text-transform:uppercase;margin:0 0 8px;">RigBuilder 3D</p><p style="font-size:15px;margin:0;color:#d4d4d4;">Generando enlace y conectando con el asesor en WhatsApp...</p></div></body></html>',
        );
        waPopup.document.close();
      } catch {
        // Ignore restricted popup document access
      }
    }

    const redirectToWhatsApp = (waUrl: string) => {
      if (waPopup && !waPopup.closed) {
        waPopup.location.replace(waUrl);
        return;
      }
      window.location.assign(waUrl);
    };

    try {
      let codeToUse = shareCode;
      let latestScore = activeAiEvaluation?.scoreOutOf10 ?? null;

      if (codeToUse) {
        const updated = await hardwareApiClient.updateSharedBuild(codeToUse, {
          ...(reevalError ? { build } : {}),
          name: buildName,
          includeAssemblyService,
          priceBuildEnsamble: includeAssemblyService ? 10 : null,
          ...(targetBudgetUsd !== null ? { targetBudgetUsd } : {}),
        });
        const resolvedEval = updated.aiEvaluation ?? activeAiEvaluation ?? null;
        if (updated.aiEvaluation) {
          setLiveAiEvaluation(updated.aiEvaluation);
        }
        latestScore = resolvedEval?.scoreOutOf10 ?? latestScore;
        onPersistSharedBuild?.(
          codeToUse,
          resolvedEval,
          buildName,
          includeAssemblyService,
          build,
        );
      } else {
        const result = await hardwareApiClient.shareBuild(build, {
          name: buildName,
          includeAssemblyService,
          ...(targetBudgetUsd !== null ? { targetBudgetUsd } : {}),
        });
        codeToUse = result.shareCode;
        lastSelfSharedCodeRef.current = codeToUse;
        const resolvedEval = result.aiEvaluation ?? activeAiEvaluation ?? null;
        if (resolvedEval) {
          setLiveAiEvaluation(resolvedEval);
        }
        latestScore = resolvedEval?.scoreOutOf10 ?? latestScore;
        onPersistSharedBuild?.(
          codeToUse,
          resolvedEval,
          buildName,
          includeAssemblyService,
          build,
        );
      }

      if (codeToUse) {
        recentBuildsStorage.recordBuild({
          shareCode: codeToUse,
          name: buildName,
          totalPriceUsd: grandTotalUSD,
          itemCount: Object.values(build).filter(Boolean).length,
        });
      }

      const shareUrl = codeToUse
        ? `${window.location.origin}/list/${codeToUse}`
        : window.location.href;
      if (codeToUse) {
        window.history.replaceState({}, '', `/list/${codeToUse}`);
      }

      soundEffects.playSuccessChime();
      redirectToWhatsApp(
        buildSellerWhatsAppUrl({
          buildName,
          build,
          grandTotalUsd: grandTotalUSD,
          includeAssemblyService,
          shareUrl,
          aiScoreOutOf10: latestScore,
        }),
      );
    } catch {
      const fallbackUrl = shareCode
        ? `${window.location.origin}/list/${shareCode}`
        : window.location.href;
      redirectToWhatsApp(
        buildSellerWhatsAppUrl({
          buildName,
          build,
          grandTotalUsd: grandTotalUSD,
          includeAssemblyService,
          shareUrl: fallbackUrl,
          aiScoreOutOf10: activeAiEvaluation?.scoreOutOf10 ?? null,
        }),
      );
    } finally {
      setIsSharing(false);
    }
  };

  const handleSelectRecentBuild = (code: string) => {
    if (onLoadSharedBuild) {
      onLoadSharedBuild(code);
    } else if (onNavigate) {
      window.history.pushState({}, '', `/list/${code}`);
      window.location.reload();
    }
  };

  return (
    <div className="w-full py-8 md:py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* 1. SECCIÓN DE ENCABEZADO */}
        <div
          ref={headerContainerRef}
          className="pb-5 sm:pb-7 border-b border-[#2e2e2e] flex flex-col gap-3.5"
        >
          {/* Fila 1: Volver + Resumen del Ensamble a la izquierda; Compartir (solo icono en móvil) a la derecha */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                aria-label={onBackToWizard ? 'Volver a los Ensambles' : 'Volver a Modificar Piezas'}
                title={onBackToWizard ? 'Volver a los Ensambles' : 'Volver a Modificar Piezas'}
                onClick={(e) => {
                  pulseActionButton(e.currentTarget, 1.06);
                  if (onBackToWizard) {
                    onBackToWizard();
                  } else if (onBackToBuilder) {
                    onBackToBuilder();
                  } else if (onNavigate) {
                    onNavigate('builder');
                  }
                  soundEffects.playClick();
                }}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#181818] hover:bg-[#242424] border border-[#2e2e2e] hover:border-[#3ecf8e]/50 text-[#b4b4b4] hover:text-[#fafafa] cursor-pointer flex items-center justify-center shrink-0"
              >
                <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M11 17l-5-5m0 0l5-5m-5 5h12"
                  />
                </svg>
              </button>

              <span className="text-[11px] sm:text-xs font-mono uppercase tracking-wider text-[#3ecf8e] leading-none truncate">
                Resumen del Ensamble
              </span>
            </div>

            <button
              type="button"
              aria-label={isSharing ? 'Preparando envío por WhatsApp' : 'Enviar ensamble por WhatsApp al asesor'}
              title={isSharing ? 'Abriendo WhatsApp...' : 'Enviar ensamble por WhatsApp al asesor'}
              onClick={(e) => {
                pulseActionButton(e.currentTarget, 1.04);
                void handleShareToWhatsApp();
              }}
              disabled={isSharing}
              className="w-8 h-8 sm:w-auto sm:h-auto sm:px-4 sm:py-2 bg-[#242424] hover:bg-[#2e2e2e] disabled:opacity-50 text-xs text-[#fafafa] rounded-full border border-[#393939] hover:border-[#3ecf8e]/40 cursor-pointer flex items-center justify-center sm:gap-2 shrink-0 whitespace-nowrap"
            >
              {isSharing ? (
                <div
                  ref={shareSpinnerRef}
                  className="w-3.5 h-3.5 border-2 border-[#3ecf8e] border-t-transparent rounded-full shrink-0"
                />
              ) : (
                <svg
                  className="w-4 h-4 text-[#25D366] shrink-0"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M20.52 3.48A11.82 11.82 0 0012.07 0C5.5 0 .16 5.34.16 11.91c0 2.1.55 4.15 1.6 5.96L0 24l6.3-1.65a11.86 11.86 0 005.77 1.47h.01c6.57 0 11.91-5.34 11.91-11.91 0-3.18-1.24-6.17-3.47-8.43zm-8.44 18.34h-.01a9.87 9.87 0 01-5.03-1.38l-.36-.21-3.74.98 1-3.65-.23-.37a9.84 9.84 0 01-1.51-5.29c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 012.89 7c0 5.45-4.44 9.89-9.88 9.89zm5.42-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.72.23 1.37.2 1.89.12.58-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z" />
                </svg>
              )}
              <span className="hidden sm:inline">
                {isSharing ? 'Abriendo WhatsApp...' : 'Enviar por WhatsApp'}
              </span>
            </button>
          </div>

          {/* Fila 2: Título editable + badge de compatibilidad alineados */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {isEditingName ? (
                <input
                  type="text"
                  value={buildName}
                  onChange={(e) => {
                    setBuildName(e.target.value);
                    onUpdateBuildName?.(e.target.value);
                  }}
                  onBlur={handleFinishEditingName}
                  onKeyDown={(e) => e.key === 'Enter' && handleFinishEditingName()}
                  autoFocus
                  className="w-full sm:w-auto sm:min-w-[280px] max-w-xl bg-[#181818] border border-[#3ecf8e] px-3 py-1 rounded-xl text-xl sm:text-3xl font-normal text-[#fafafa] focus:outline-none"
                />
              ) : (
                <h1
                  onClick={() => {
                    setIsEditingName(true);
                    soundEffects.playClick();
                  }}
                  className="text-2xl sm:text-4xl font-normal text-[#fafafa] tracking-tight cursor-pointer hover:text-[#3ecf8e] transition-colors inline-flex items-center gap-2 leading-tight"
                  title="Haz clic para renombrar tu ensamble"
                >
                  <span>{buildName}</span>
                  <svg
                    className="w-4 h-4 text-[#898989] shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                    />
                  </svg>
                </h1>
              )}

              <span
                aria-label={report.hasErrors ? 'Incompatibilidad Detectada' : '100% Compatible y Certificado'}
                title={report.hasErrors ? 'Incompatibilidad Detectada' : '100% Compatible y Certificado'}
                className={`inline-flex items-center justify-center sm:justify-start gap-1.5 w-6 h-6 sm:w-auto sm:h-auto sm:px-2.5 sm:py-0.5 rounded-full text-[11px] font-medium leading-none shrink-0 ${
                  report.hasErrors
                    ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                    : 'bg-[#1f4b37] text-[#3ecf8e] border border-[#3ecf8e]'
                }`}
              >
                <span
                  ref={statusDotRef}
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    report.hasErrors ? 'bg-red-400' : 'bg-[#3ecf8e]'
                  }`}
                />
                <span className="hidden sm:inline">
                  {report.hasErrors ? 'Incompatibilidad Detectada' : '100% Compatible y Certificado'}
                </span>
              </span>
            </div>

            <p className="text-xs text-[#898989] leading-relaxed">
              Cotización y ficha técnica generada por RigBuilder 3D con auditoría Ángel de la Guarda.
            </p>
          </div>
        </div>

        {/* 2. SECCIÓN DE EVALUACIÓN FINAL ESTILO DOCUMENTACIÓN SUPABASE (DESPLEGABLE LIMPIO) */}
        {(showAiSkeleton || activeAiEvaluation) && (
          <div className="my-8 border-y border-[#262626] py-5">
            {/* Header / Botón Desplegable */}
            <div className="relative w-full flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsAiOpen((prev) => !prev)}
                  className="shrink-0 text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-[#3ecf8e] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3ecf8e] shrink-0" />
                  <span>Ángel de la Guarda</span>
                </button>

                <span className="text-[#444] hidden sm:inline shrink-0">•</span>

                {showAiSkeleton ? (
                  <span className="inline-flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-mono px-2 sm:px-2.5 py-0.5 rounded bg-[#1c1c1c] text-[#898989] border border-[#2e2e2e] min-w-0">
                    <span className="w-2.5 h-2.5 border border-[#3ecf8e] border-t-transparent rounded-full animate-spin shrink-0" />
                    <span className="text-[#fafafa]/80 animate-pulse truncate">
                      <span className="sm:hidden">
                        {isReevaluating ? 'Reevaluando...' : 'Analizando...'}
                      </span>
                      <span className="hidden sm:inline">
                        {isReevaluating ? 'Reevaluando en tiempo real...' : 'Analizando arquitectura...'}
                      </span>
                    </span>
                  </span>
                ) : activeAiEvaluation ? (
                  <div ref={scoreTooltipRef} className="sm:relative group/score inline-flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (scoreParaEl10) {
                          soundEffects.playClick();
                          setIsScoreTipOpen((prev) => !prev);
                        } else {
                          setIsAiOpen((prev) => !prev);
                        }
                      }}
                      aria-expanded={scoreParaEl10 ? isScoreTipOpen : undefined}
                      aria-label={
                        scoreParaEl10
                          ? `Score ${activeAiEvaluation.scoreOutOf10} de 10. Tocá para ver recomendación para llegar al 10`
                          : `Score ${activeAiEvaluation.scoreOutOf10} de 10`
                      }
                      className={`text-[10px] sm:text-[11px] font-mono px-2 sm:px-2.5 py-0.5 rounded bg-[#1c1c1c] text-[#898989] border border-[#2e2e2e] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        scoreParaEl10
                          ? `[@media(hover:hover)]:group-hover/score:border-[#3ecf8e]/60 [@media(hover:hover)]:group-hover/score:text-[#d4d4d4] ${
                              isScoreTipOpen ? 'border-[#3ecf8e]/70 text-[#d4d4d4]' : ''
                            }`
                          : ''
                      }`}
                    >
                      <span>
                        Score{' '}
                        <strong
                          className={`text-[#fafafa] ${
                            scoreParaEl10 ? 'underline decoration-dotted decoration-[#3ecf8e]/70 underline-offset-4' : ''
                          }`}
                        >
                          {activeAiEvaluation.scoreOutOf10}/10
                        </strong>
                        <span className="hidden sm:inline"> · {activeAiEvaluation.tierLabel}</span>
                      </span>
                      {scoreParaEl10 && (
                        <span
                          className={`inline-flex items-center px-1 rounded text-[9px] font-mono border ${
                            scoreParaEl10.necesario
                              ? 'border-amber-400/40 text-amber-300 bg-amber-500/10'
                              : 'border-[#3ecf8e]/40 text-[#3ecf8e] bg-[#3ecf8e]/10'
                          }`}
                          aria-hidden="true"
                        >
                          {scoreParaEl10.necesario ? '↗10' : '✓10'}
                        </span>
                      )}
                    </button>

                    {scoreParaEl10 && (
                      <div
                        role="tooltip"
                        onClick={() => setIsScoreTipOpen(false)}
                        className={`transition-all duration-150 absolute top-full left-0 right-0 sm:right-auto mt-2 z-30 sm:w-96 p-3.5 rounded-lg bg-[#161616] border border-[#2e2e2e] shadow-2xl shadow-black/75 text-left space-y-1.5 ${
                          isScoreTipOpen
                            ? 'opacity-100 visible translate-y-0 pointer-events-auto cursor-pointer'
                            : 'pointer-events-none opacity-0 invisible translate-y-1 [@media(hover:hover)]:group-hover/score:opacity-100 [@media(hover:hover)]:group-hover/score:visible [@media(hover:hover)]:group-hover/score:translate-y-0'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10px] font-mono uppercase tracking-wider font-semibold ${
                              scoreParaEl10.necesario ? 'text-amber-300' : 'text-[#3ecf8e]'
                            }`}
                          >
                            {scoreParaEl10.necesario ? 'Para llegar al 10/10' : 'Equipo 10/10'}
                          </span>
                          <span className="text-[10px] font-mono text-[#737373]">
                            <span className="sm:hidden">
                              {isScoreTipOpen ? 'Tocar para cerrar' : ''}
                            </span>
                            <span className="hidden sm:inline">
                              {scoreParaEl10.necesario ? 'Mejora clave' : 'Sin cambios necesarios'}
                            </span>
                          </span>
                        </div>
                        <p className="text-xs text-[#d4d4d4] leading-relaxed font-sans normal-case">
                          {scoreParaEl10.recomendacion}
                        </p>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => setIsAiOpen((prev) => !prev)}
                aria-expanded={isAiOpen}
                aria-label={isAiOpen ? 'Ocultar análisis de Ángel de la Guarda' : 'Ver análisis de Ángel de la Guarda'}
                className="flex-1 flex items-center justify-end gap-2 text-xs text-[#898989] hover:text-[#fafafa] transition-colors cursor-pointer py-0.5 pl-1"
              >
                <span className="text-[11px] font-mono hidden sm:inline">
                  {isAiOpen ? 'Ocultar' : 'Ver análisis'}
                </span>
                <svg
                  className={`w-4 h-4 text-[#898989] transition-transform duration-200 shrink-0 ${
                    isAiOpen ? 'rotate-180 text-[#3ecf8e]' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>

            {/* Contenido Desplegable (Sin contenedores raros ni bordes encajonados) */}
            {isAiOpen && (
              <div className="pt-6 space-y-6">
                {showAiSkeleton ? (
                  <div
                    className="space-y-6"
                    role="status"
                    aria-live="polite"
                    aria-label="Reevaluando ensamble con Ángel de la Guarda"
                  >
                    <div className="flex items-center gap-2.5 text-xs font-mono text-[#3ecf8e]">
                      <div className="w-3.5 h-3.5 border-2 border-[#3ecf8e] border-t-transparent rounded-full animate-spin" />
                      <span>
                        {isReevaluating
                          ? 'Recalculando valoración, cuellos de botella y rendimiento en tiempo real...'
                          : 'Analizando arquitectura del ensamble...'}
                      </span>
                    </div>

                    {/* Veredicto Skeleton */}
                    <div className="space-y-2.5 max-w-4xl animate-pulse">
                      <div className="h-3.5 bg-[#242424] rounded w-11/12" />
                      <div className="h-3.5 bg-[#242424] rounded w-3/4" />
                    </div>

                    {/* 3 Columnas Skeleton */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4 border-t border-[#1e1e1e] animate-pulse">
                      <div className="space-y-3">
                        <div className="h-3 bg-[#3ecf8e]/25 rounded w-40" />
                        <div className="space-y-2">
                          <div className="h-2.5 bg-[#242424] rounded w-full" />
                          <div className="h-2.5 bg-[#242424] rounded w-5/6" />
                          <div className="h-2.5 bg-[#242424] rounded w-11/12" />
                          <div className="h-2.5 bg-[#242424] rounded w-2/3" />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="h-3 bg-[#38bdf8]/25 rounded w-36" />
                        <div className="space-y-2">
                          <div className="h-2.5 bg-[#242424] rounded w-full" />
                          <div className="h-2.5 bg-[#242424] rounded w-5/6" />
                          <div className="h-2.5 bg-[#242424] rounded w-4/5" />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="h-3 bg-[#fafafa]/20 rounded w-32" />
                        <div className="space-y-2">
                          <div className="h-2.5 bg-[#242424] rounded w-11/12" />
                          <div className="h-2.5 bg-[#242424] rounded w-4/5" />
                          <div className="h-2.5 bg-[#242424] rounded w-2/3" />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : activeAiEvaluation ? (
                  <>
                    {/* Veredicto en prosa limpia */}
                    <p className="text-sm text-[#d4d4d4] leading-relaxed max-w-4xl">
                      {activeAiEvaluation.verdictSummary}
                    </p>

                    {/* 3 Columnas Tipográficas Estilo Supabase Docs */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4 border-t border-[#1e1e1e]">
                      <div className="space-y-2">
                        <h3 className="text-xs font-mono uppercase tracking-wider text-[#3ecf8e]">
                          Juegos y Productividad
                        </h3>
                        <ul className="space-y-2 text-xs text-[#a3a3a3] leading-relaxed">
                          {activeAiEvaluation.gamingAndWorkloads.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-[#3ecf8e] mt-0.5 select-none">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-xs font-mono uppercase tracking-wider text-[#38bdf8]">
                          Cuellos de Botella
                        </h3>
                        <p className="text-xs text-[#a3a3a3] leading-relaxed">
                          {activeAiEvaluation.bottleneckAnalysis}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-xs font-mono uppercase tracking-wider text-[#fafafa]">
                          Facilidad y Futuro
                        </h3>
                        <p className="text-xs text-[#a3a3a3] leading-relaxed">
                          {activeAiEvaluation.upgradeEase}
                        </p>
                      </div>
                    </div>
                  </>
                ) : null}

                {reevalError && !showAiSkeleton && (
                  <div className="text-xs font-mono text-amber-300/90 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2 flex items-center justify-between gap-3">
                    <span>{reevalError}</span>
                    <button
                      type="button"
                      onClick={() => void reevaluateBuild(build)}
                      className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 transition-colors cursor-pointer shrink-0"
                    >
                      Reintentar
                    </button>
                  </div>
                )}

                {/* Recomendaciones de Catálogo limpias */}
                {mergedCatalogRecommendations.length > 0 && (
                  <div className="pt-4 border-t border-[#1e1e1e] space-y-3">
                    <h4 className="text-xs font-mono uppercase tracking-wider text-[#898989]">
                      Alternativas disponibles en catálogo
                    </h4>
                    <div className="divide-y divide-[#222]">
                      {mergedCatalogRecommendations.map((rec) => {
                        const catalogMatch = catalog.find(
                          (c) => c.id === rec.recommendedComponentId,
                        );
                        const isApplied = build[rec.category]?.id === rec.recommendedComponentId;

                        return (
                          <div
                            key={rec.recommendedComponentId}
                            className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-mono uppercase text-[#3ecf8e]">
                                  {CATEGORY_INFO[rec.category]?.shortName ?? rec.category}
                                </span>
                                <span className="text-[#fafafa] font-medium">
                                  {rec.recommendedComponentName}
                                </span>
                                <span className="font-mono text-[#898989]">
                                  (${rec.priceUsd} USD)
                                </span>
                                {isApplied && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[#3ecf8e]/15 text-[#3ecf8e] border border-[#3ecf8e]/30 flex items-center gap-1">
                                    <svg className="w-3 h-3 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Aplicado</span>
                                  </span>
                                )}
                              </div>
                              <p className="text-[#898989] text-[11px]">{rec.reason}</p>
                            </div>

                            {catalogMatch && onSelectComponent && (
                              isApplied ? (
                                <button
                                  type="button"
                                  disabled={showAiSkeleton}
                                  onClick={() => handleUndoRecommendation(rec)}
                                  className="px-3 py-1.5 rounded-md bg-[#242424] hover:bg-amber-400 text-amber-300 hover:text-[#121212] border border-amber-500/40 font-medium text-xs self-start sm:self-auto transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                                  title="Restaurar la pieza que tenías antes en esta categoría"
                                >
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h10a5 5 0 015 5v2M3 10l6-6M3 10l6 6" />
                                  </svg>
                                  <span>Deshacer</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={showAiSkeleton}
                                  onClick={() => handleApplyRecommendation(rec, catalogMatch)}
                                  className="px-3 py-1.5 rounded-md bg-[#242424] hover:bg-[#3ecf8e] text-[#fafafa] hover:text-[#121212] font-medium text-xs self-start sm:self-auto transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  Aplicar Cambio
                                </button>
                              )
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. SECCIÓN DE LISTA DE CARACTERÍSTICAS & COMPATIBILIDAD */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-12">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#2e2e2e]">
              <h3 className="text-base font-medium text-[#fafafa]">
                Lista de Piezas Seleccionadas ({categories.filter((c) => build[c]).length}/8)
              </h3>
              <span className="text-xs text-[#3ecf8e] flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
                <span>Verificado por Ángel de la Guarda</span>
              </span>
            </div>

            <div className="space-y-3.5">
              {categories.map((catKey) => {
                const rawItem = build[catKey];
                const catalogMatch = rawItem
                  ? catalog.find((c) => c.id === rawItem.id || (rawItem.name && c.name === rawItem.name))
                  : undefined;
                const item = rawItem
                  ? { ...rawItem, stillImage: catalogMatch?.stillImage || rawItem.stillImage }
                  : null;
                const info = CATEGORY_INFO[catKey];

                return (
                  <div
                    key={catKey}
                    onMouseEnter={(e) => animateItemCard(e.currentTarget, -2)}
                    onMouseLeave={(e) => animateItemCard(e.currentTarget, 0)}
                    className="group p-3.5 sm:p-4 rounded-2xl bg-[#121212] border border-[#2e2e2e] flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#393939]"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1 min-w-0">
                      <SummaryCategoryThumb
                        item={item}
                        categoryName={info.name}
                        onExpand={setExpandedImage}
                      />

                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-mono text-[#898989] uppercase tracking-wide">
                            {info.name}
                          </span>
                          {item && (
                            <span className="text-[10px] text-[#3ecf8e] font-mono flex items-center gap-1 bg-[#1f4b37]/40 border border-[#3ecf8e]/30 px-2 py-0.5 rounded-full leading-none">
                              <svg className="w-3 h-3 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                              </svg>
                              <span>Compatible</span>
                            </span>
                          )}
                        </div>

                        <h4 className="text-sm sm:text-base font-medium text-[#fafafa] leading-snug">
                          {item ? item.name : <span className="text-[#898989] italic">Pieza no seleccionada</span>}
                        </h4>

                        {item && (
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#898989] font-mono pt-0.5">
                            {item.specs.socket && <span>Socket: {item.specs.socket}</span>}
                            {item.specs.ramType && <span>Memoria: {item.specs.ramType}</span>}
                            {item.specs.tdpWatts && <span>TDP: {item.specs.tdpWatts}W</span>}
                            {item.specs.wattage && <span>Potencia: {item.specs.wattage}W</span>}
                            {item.specs.vramGB && <span>VRAM: {item.specs.vramGB}GB</span>}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2.5 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-[#262626]">
                      <span className="font-mono text-base sm:text-lg font-semibold text-[#fafafa] leading-none">
                        {item ? formatMoney(item.priceUSD) : '$0'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          pulseActionButton(e.currentTarget, 1.05);
                          onEditCategory(catKey);
                          soundEffects.playClick();
                        }}
                        className="px-3.5 py-1.5 bg-[#242424] hover:bg-[#3ecf8e] text-[#b4b4b4] hover:text-[#121212] font-medium text-xs rounded-full border border-[#393939] hover:border-[#3ecf8e] cursor-pointer"
                      >
                        {item ? 'Cambiar' : 'Agregar'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. SECCIÓN DE PRECIOS Y COTIZACIÓN DESGLOSADA */}
          <div className="lg:col-span-4 space-y-6">
            <div className="p-6 rounded-2xl bg-[#181818] border border-[#2e2e2e] space-y-6">
              <h3 className="text-base font-medium text-[#fafafa] pb-3 border-b border-[#2e2e2e]">
                Cotización del Ensamble
              </h3>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between text-[#b4b4b4]">
                  <span>Subtotal Componentes (8 piezas):</span>
                  <span className="font-mono text-[#fafafa]">{formatMoney(subtotalUSD)}</span>
                </div>

                {/* <div className="flex justify-between text-[#b4b4b4]">
                  <span>Impuestos Estimados (8%):</span>
                  <span className="font-mono text-[#fafafa]">{formatMoney(estimatedTaxUSD)}</span>
                </div> */}

                <div className="flex items-center justify-between text-[#b4b4b4] pt-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={includeAssemblyService}
                      onChange={(e) => handleToggleAssembly(e.target.checked)}
                      className="accent-[#3ecf8e]"
                    />
                    <span>Ensamble y Gestión Térmica Profesional (+$10)</span>
                  </label>
                  <span className="font-mono text-[#fafafa]">
                    {includeAssemblyService ? formatMoney(10) : '$0'}
                  </span>
                </div>
              </div>

              {/* Total Final Estimado */}
              <div className="pt-4 border-t border-[#2e2e2e] flex items-baseline justify-between">
                <div>
                  <span className="text-xs text-[#898989] uppercase tracking-wider block">
                    Monto Final Estimado
                  </span>
                  <span className="text-[11px] text-[#3ecf8e]">Garantía de piezas incluida</span>
                </div>
                <span className="font-mono text-2xl font-medium text-[#fafafa]">
                  {formatMoney(grandTotalUSD)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Historial de Ensambles creados en las últimas 5 horas */}
        <RecentBuildsDropdown
          currentShareCode={shareCode}
          onSelectShareCode={handleSelectRecentBuild}
        />
      </div>

      {/* LIGHTBOX DE IMAGEN AMPLIADA */}
      {expandedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vista ampliada de ${expandedImage.alt}`}
          onClick={() => {
            soundEffects.playClick();
            setExpandedImage(null);
          }}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 cursor-zoom-out"
        >
          <div
            ref={lightboxCardRef}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#141414] border border-[#2e2e2e] rounded-2xl overflow-hidden shadow-2xl cursor-default"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5 border-b border-[#242424] bg-[#181818]">
              <div className="min-w-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#3ecf8e] block">
                  {expandedImage.categoryName}
                </span>
                <h3 className="text-xs sm:text-sm font-medium text-[#fafafa] truncate">
                  {expandedImage.alt}
                </h3>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {typeof expandedImage.priceUsd === 'number' && (
                  <span className="text-xs font-mono text-[#b4b4b4] hidden sm:inline">
                    {formatMoney(expandedImage.priceUsd)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    setExpandedImage(null);
                  }}
                  aria-label="Cerrar vista ampliada"
                  className="w-9 h-9 rounded-full bg-[#242424] hover:bg-[#3ecf8e] text-[#b4b4b4] hover:text-[#121212] border border-[#393939] hover:border-[#3ecf8e] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="bg-[#0e0e0e] p-3 sm:p-6 flex items-center justify-center max-h-[75vh]">
              <img
                src={expandedImage.src}
                alt={expandedImage.alt}
                referrerPolicy="no-referrer"
                className="max-h-[66vh] w-auto max-w-full object-contain rounded-xl select-none"
              />
            </div>

            <div className="px-4 py-2.5 sm:hidden border-t border-[#242424] bg-[#161616] flex items-center justify-between text-[11px] font-mono text-[#898989]">
              <span>
                {typeof expandedImage.priceUsd === 'number'
                  ? formatMoney(expandedImage.priceUsd)
                  : ''}
              </span>
              <span>Tocá afuera o la X para cerrar</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
