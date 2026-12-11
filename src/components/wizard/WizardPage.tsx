import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { ActivePage, BuildConfiguration, ComponentItem } from '../../types/pcBuilder';
import { hardwareApiClient } from '../../services/hardwareApi';
import { soundEffects } from '../../utils/soundEffects';
import { generateWizardProposals } from './wizardMockData';
import { WizardResultsView } from './WizardResultsView';
import { WizardStepContent } from './WizardStepContent';
import { wizardStorage } from './wizardStorage';
import { ProposalTier, WizardAnswers, WizardBuildProposal } from './wizardTypes';

interface WizardPageProps {
  catalog: ComponentItem[];
  onNavigate: (page: ActivePage) => void;
  onApplyBuild: (
    selectedBuild: BuildConfiguration,
    buildName: string,
    includeAssemblyService: boolean,
    targetPage: 'summary' | 'builder',
    budgetMaxUsd: number,
  ) => void;
}

const DEFAULT_ANSWERS: WizardAnswers = {
  primaryUsage: 'gaming',
  budgetMaxUsd: 1300,
  specificWorkloads: ['1080p_competitive'],
  sizePreference: 'standard',
  cpuBrandPreference: 'any',
  assemblyService: true,
};

function animateWithJs(
  el: HTMLElement | null,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation | null {
  if (!el || typeof el.animate !== 'function') return null;
  el.getAnimations().forEach((anim) => anim.cancel());
  return el.animate(keyframes, options);
}

export const WizardPage: React.FC<WizardPageProps> = ({
  catalog,
  onNavigate,
  onApplyBuild,
}) => {
  const existingSession = wizardStorage.loadSession();

  const [answers, setAnswers] = useState<WizardAnswers>(
    existingSession?.answers ?? DEFAULT_ANSWERS,
  );
  const [currentStep, setCurrentStep] = useState<number>(
    existingSession?.currentStep ?? 1,
  );
  const [isFinished, setIsFinished] = useState<boolean>(
    existingSession?.isFinished ?? false,
  );
  const [proposals, setProposals] = useState<WizardBuildProposal[]>(
    existingSession?.proposals ?? [],
  );
  const [activeTierFilter, setActiveTierFilter] = useState<'all' | ProposalTier>(
    existingSession?.activeTierFilter ?? 'all',
  );
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [displayedProgress, setDisplayedProgress] = useState<number>(
    Math.round(((existingSession?.currentStep ?? 1) / 6) * 100),
  );
  const [stepDirection, setStepDirection] = useState<'forward' | 'backward'>('forward');

  const headerRef = useRef<HTMLDivElement | null>(null);
  const stepStageRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const spinnerRef = useRef<HTMLDivElement | null>(null);
  const resultsStageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    wizardStorage.saveSession({
      answers,
      currentStep,
      isFinished,
      proposals,
      activeTierFilter,
    });
  }, [answers, currentStep, isFinished, proposals, activeTierFilter]);

  useLayoutEffect(() => {
    animateWithJs(
      headerRef.current,
      [
        { opacity: 0, transform: 'translateY(-8px)' },
        { opacity: 1, transform: 'translateY(0px)' },
      ],
      { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
    );
  }, []);

  useLayoutEffect(() => {
    if (isGenerating || isFinished) return;
    const offsetX = stepDirection === 'forward' ? 24 : -24;
    animateWithJs(
      stepStageRef.current,
      [
        { opacity: 0, transform: `translateX(${offsetX}px)` },
        { opacity: 1, transform: 'translateX(0px)' },
      ],
      { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
    );
  }, [currentStep, isGenerating, isFinished, stepDirection]);

  useEffect(() => {
    if (isGenerating || isFinished) return;

    const targetPercent = Math.round((currentStep / 6) * 100);
    const startPercent = displayedProgress;
    const delta = targetPercent - startPercent;
    const duration = 260;
    const startTime = performance.now();
    let rafId = 0;

    animateWithJs(
      progressFillRef.current,
      [
        { width: `${startPercent}%` },
        { width: `${targetPercent}%` },
      ],
      { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
    );

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplayedProgress(Math.round(startPercent + delta * eased));
      if (elapsed < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [currentStep, isGenerating, isFinished]);

  useLayoutEffect(() => {
    if (!isGenerating) return;
    const anim = animateWithJs(
      spinnerRef.current,
      [
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(360deg)' },
      ],
      { duration: 850, iterations: Infinity, easing: 'linear' },
    );
    return () => anim?.cancel();
  }, [isGenerating]);

  useLayoutEffect(() => {
    if (!isFinished || isGenerating) return;
    animateWithJs(
      resultsStageRef.current,
      [
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'translateY(0px)' },
      ],
      { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
    );
  }, [isFinished, isGenerating]);

  const handleChangeAnswer = <K extends keyof WizardAnswers>(
    key: K,
    value: WizardAnswers[K],
  ) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const handleStepChange = (nextStep: number) => {
    soundEffects.playClick();
    setStepDirection(nextStep > currentStep ? 'forward' : 'backward');
    setCurrentStep(nextStep);
  };

  const handleFinishWizard = async () => {
    soundEffects.playSuccessChime();
    setIsGenerating(true);

    const generated = generateWizardProposals(catalog, answers);
    let enriched = generated;

    if (generated.length > 0) {
      try {
        const titles = await hardwareApiClient.generateWizardTitles(
          generated.map((p) => ({
            id: p.id,
            tier: p.tier,
            ...(p.build.cpu ? { cpu: p.build.cpu.name } : {}),
            ...(p.build.motherboard ? { motherboard: p.build.motherboard.name } : {}),
            ...(p.build.gpu ? { gpu: p.build.gpu.name } : {}),
            ...(p.build.ram ? { ram: p.build.ram.name } : {}),
            ...(p.build.storage ? { storage: p.build.storage.name } : {}),
            ...(p.build.psu ? { psu: p.build.psu.name } : {}),
            ...(p.build.cooler ? { cooler: p.build.cooler.name } : {}),
            ...(p.build.case ? { pcCase: p.build.case.name } : {}),
            priceUsd: p.totalPriceUsd,
          })),
          answers,
        );

        const titleById = new Map(titles.map((t) => [t.id, t]));
        enriched = generated.map((p) => {
          const copy = titleById.get(p.id);
          if (!copy) return p;
          return {
            ...p,
            badge: copy.badge_superior || p.badge,
            title: copy.titulo_principal || p.title,
            subtitle: copy.subtitulo_gancho || p.subtitle,
            performanceTarget: copy.rendimiento_objetivo || p.performanceTarget,
            aiExplanation: copy.explicacion_ia || p.aiExplanation,
          };
        });
      } catch {
        // Keep deterministic titles if Worker is offline
      }
    }

    setProposals(enriched);
    setActiveTierFilter('all');
    setIsFinished(true);
    setIsGenerating(false);
  };

  const handleRestartWizard = () => {
    soundEffects.playClick();
    setStepDirection('backward');
    setDisplayedProgress(Math.round((1 / 6) * 100));
    setIsFinished(false);
    setCurrentStep(1);
    setProposals([]);
    setActiveTierFilter('all');
  };

  return (
    <div className="w-full py-8 md:py-14">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Cabecera */}
        <div
          ref={headerRef}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#2e2e2e]"
        >
          <div className="space-y-1.5">
            <span className="text-xs font-mono uppercase tracking-wider text-[#3ecf8e] block">
              Asistente Inteligente • 6 Pasos
            </span>
            <h1 className="text-2xl sm:text-3xl font-medium text-[#fafafa] tracking-tight leading-tight">
              Encontrá tu PC Ideal
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              onNavigate('builder');
            }}
            className="px-4 py-2 rounded-xl bg-[#181818] hover:bg-[#242424] border border-[#2e2e2e] text-xs text-[#b4b4b4] hover:text-[#fafafa] cursor-pointer self-start sm:self-auto"
          >
            Ir al Armador Manual →
          </button>
        </div>

        {isGenerating ? (
          <div className="py-16 px-6 text-center space-y-4 bg-[#161616] border border-[#2e2e2e] rounded-2xl">
            <div
              ref={spinnerRef}
              className="w-10 h-10 mx-auto border-2 border-[#3ecf8e] border-t-transparent rounded-full"
            />
            <div className="space-y-1">
              <p className="text-sm text-[#fafafa] font-medium">
                Diseñando propuestas compatibles con tu presupuesto...
              </p>
              <p className="text-xs text-[#898989]">
                Validando sockets, memorias, fuentes y equilibrio térmico.
              </p>
            </div>
          </div>
        ) : isFinished ? (
          <div ref={resultsStageRef}>
            <WizardResultsView
              answers={answers}
              proposals={proposals}
              activeTierFilter={activeTierFilter}
              onChangeTierFilter={setActiveTierFilter}
              onSelectProposal={(proposal, mode) => {
                onApplyBuild(
                  proposal.build,
                  proposal.title,
                  answers.assemblyService,
                  mode,
                  answers.budgetMaxUsd,
                );
              }}
              onRestartWizard={handleRestartWizard}
            />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Barra de progreso */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-4 text-xs font-mono text-[#898989]">
                <span>Paso {currentStep} de 6</span>
                <span className="text-[#3ecf8e] font-semibold">{displayedProgress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#242424] overflow-hidden">
                <div
                  ref={progressFillRef}
                  className="h-full bg-[#3ecf8e] rounded-full"
                  style={{ width: `${Math.round((currentStep / 6) * 100)}%` }}
                />
              </div>
            </div>

            <div ref={stepStageRef} className="min-h-[260px]">
              <WizardStepContent
                currentStep={currentStep}
                answers={answers}
                onChangeAnswer={handleChangeAnswer}
              />
            </div>

            {/* Navegación del Wizard */}
            <div className="flex items-center justify-between gap-4 pt-5 border-t border-[#242424]">
              <button
                type="button"
                disabled={currentStep === 1}
                onClick={() => handleStepChange(Math.max(1, currentStep - 1))}
                className="px-5 py-2.5 rounded-xl bg-[#181818] hover:bg-[#242424] disabled:opacity-30 border border-[#2e2e2e] text-xs font-medium text-[#fafafa] cursor-pointer"
              >
                ← Anterior
              </button>

              {currentStep < 6 ? (
                <button
                  type="button"
                  onClick={() => handleStepChange(Math.min(6, currentStep + 1))}
                  className="px-6 py-2.5 rounded-xl bg-[#3ecf8e] hover:bg-[#3ecf8e]/90 text-[#121212] text-xs font-semibold cursor-pointer shadow-lg shadow-[#3ecf8e]/20"
                >
                  Siguiente →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinishWizard}
                  className="px-6 py-2.5 rounded-xl bg-[#3ecf8e] hover:bg-[#3ecf8e]/90 text-[#121212] text-xs font-semibold cursor-pointer shadow-lg shadow-[#3ecf8e]/20"
                >
                  Ver Mis Propuestas →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};