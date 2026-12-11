import React, { useLayoutEffect, useRef, useState } from 'react';
import { soundEffects } from '../../utils/soundEffects';
import { WIZARD_MEDIA_ASSETS } from './wizardMediaConfig';
import { WizardMediaSlotRenderer } from './WizardMediaSlotRenderer';
import { ProposalTier, WizardAnswers, WizardBuildProposal } from './wizardTypes';
import { ComponentItem } from '../../types/pcBuilder';

function getComponentBenefit(category: string, item: ComponentItem | null | undefined): string {
  if (!item) return '';
  const n = (item.name || '').toLowerCase();

  if (category === 'cpu') {
    if (n.includes('7800x3d')) return 'Velocidad extrema';
    if (n.includes('14700k') || n.includes('i7')) return 'Potencia multitarea';
    if (n.includes('7600') || n.includes('5600')) return 'Respuesta inmediata';
    if (n.includes('i5')) return 'Fluidez garantizada';
    return 'Velocidad y fluidez';
  }

  if (category === 'gpu') {
    if (n.includes('4080') || n.includes('4070')) return 'Gráficos ultra en 2K y 4K';
    if (n.includes('7800')) return '16GB VRAM para texturas ultra';
    if (n.includes('4060')) return 'Gráficos altos a 100+ FPS';
    if (n.includes('1650')) return 'Juegos fluidos en 1080p';
    return 'Fluidez y nitidez gráfica';
  }

  if (category === 'ram') {
    if (n.includes('ddr5')) return 'Multitarea sin trabas';
    if (n.includes('32gb') || n.includes('64gb')) return 'Multitarea sin tirones';
    return 'Cero demoras';
  }

  if (category === 'storage') {
    if (n.includes('4tb') || n.includes('2tb')) return 'Espacio para +30 juegos pesados';
    if (n.includes('1tb')) return 'Espacio para +15 juegos pesados';
    return 'Cargas veloces';
  }

  return '';
}

function animateCardLift(el: HTMLElement | null, liftY: number) {
  if (!el || typeof el.animate !== 'function') return;
  el.getAnimations().forEach((anim) => anim.cancel());
  el.animate(
    [{ transform: `translateY(${liftY}px)` }],
    { duration: 190, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
  );
}

interface WizardResultsViewProps {
  answers: WizardAnswers;
  proposals: WizardBuildProposal[];
  activeTierFilter?: 'all' | ProposalTier;
  onChangeTierFilter?: (filter: 'all' | ProposalTier) => void;
  onSelectProposal: (proposal: WizardBuildProposal, mode: 'summary' | 'builder') => void;
  onRestartWizard: () => void;
}

export const WizardResultsView: React.FC<WizardResultsViewProps> = ({
  answers,
  proposals,
  activeTierFilter: propActiveTierFilter,
  onChangeTierFilter,
  onSelectProposal,
  onRestartWizard,
}) => {
  const [internalTierFilter, setInternalTierFilter] = useState<'all' | ProposalTier>('all');

  const requestedFilter = propActiveTierFilter ?? internalTierFilter;
  const setActiveTierFilter = (filter: 'all' | ProposalTier) => {
    setInternalTierFilter(filter);
    onChangeTierFilter?.(filter);
  };

  const budgetCount = proposals.filter((p) => p.tier === 'budget').length;
  const balancedCount = proposals.filter((p) => p.tier === 'balanced').length;
  const formula1Count = proposals.filter((p) => p.tier === 'formula1').length;

  const activeTierFilter: 'all' | ProposalTier =
    (requestedFilter === 'budget' && budgetCount === 0) ||
    (requestedFilter === 'balanced' && balancedCount === 0) ||
    (requestedFilter === 'formula1' && formula1Count === 0)
      ? 'all'
      : requestedFilter;

  const filteredProposals =
    activeTierFilter === 'all'
      ? proposals
      : proposals.filter((p) => p.tier === activeTierFilter);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const pulseDotRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    const dot = pulseDotRef.current;
    if (dot && typeof dot.animate === 'function') {
      dot.getAnimations().forEach((a) => a.cancel());
      dot.animate(
        [
          { opacity: 1, transform: 'scale(1)' },
          { opacity: 0.35, transform: 'scale(0.8)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 1600, iterations: Infinity, easing: 'ease-in-out' },
      );
    }
  }, []);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || typeof grid.animate !== 'function') return;

    const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-proposal-card="true"]'));
    cards.forEach((card, idx) => {
      card.getAnimations().forEach((anim) => anim.cancel());
      card.animate(
        [
          { opacity: 0, transform: 'translateY(16px) scale(0.985)' },
          { opacity: 1, transform: 'translateY(0px) scale(1)' },
        ],
        {
          duration: 320,
          delay: Math.min(idx * 65, 320),
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'both',
        },
      );
    });
  }, [activeTierFilter, filteredProposals.length]);

  return (
    <div className="space-y-8 pb-12">
      {/* Resumen del perfil del usuario */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#181818] border border-[#2e2e2e] flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span
              ref={pulseDotRef}
              className="w-2 h-2 rounded-full bg-[#3ecf8e] inline-block"
            />
            <span className="text-[11px] font-mono uppercase text-[#3ecf8e] tracking-wider">
              Propuestas Generadas por la IA
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#fafafa] leading-snug">
            Encontramos {proposals.length} ensambles ideales para vos
          </h2>
          <p className="text-xs text-[#898989] font-mono leading-relaxed">
            Objetivo: <span className="text-[#fafafa] uppercase">{answers.primaryUsage}</span> • Presupuesto máx:{' '}
            <span className="text-[#3ecf8e]">${answers.budgetMaxUsd} USD</span> • Formato:{' '}
            <span className="text-[#fafafa] uppercase">{answers.sizePreference}</span> • Entrega:{' '}
            <span className="text-[#fafafa]">{answers.assemblyService ? 'Armado y testeado' : 'Piezas en caja'}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEffects.playClick();
            onRestartWizard();
          }}
          className="px-4 py-2.5 rounded-xl bg-[#242424] hover:bg-[#2c2c2c] border border-[#333] text-xs text-[#fafafa] font-medium cursor-pointer shrink-0 self-start md:self-auto flex items-center gap-2"
        >
          <svg className="w-4 h-4 text-[#898989]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span>Cambiar Respuestas</span>
        </button>
      </div>

      {/* Tabs de Filtro por Tier Temático (Con iconos animados de Flaticon) */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-[#242424] pb-4">
        <button
          type="button"
          onClick={() => {
            soundEffects.playClick();
            setActiveTierFilter('all');
          }}
          className={`px-4 py-2 rounded-xl text-xs font-medium cursor-pointer flex items-center gap-2 ${
            activeTierFilter === 'all'
              ? 'bg-[#3ecf8e] text-[#121212] font-semibold shadow-md shadow-[#3ecf8e]/20'
              : 'bg-[#181818] text-[#898989] hover:text-[#fafafa] border border-[#2e2e2e]'
          }`}
        >
          <span>Todas las propuestas</span>
          <span className="font-mono text-[11px] opacity-80">({proposals.length})</span>
        </button>

        {budgetCount > 0 && (
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              setActiveTierFilter('budget');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-medium cursor-pointer flex items-center gap-2 ${
              activeTierFilter === 'budget'
                ? 'bg-emerald-500 text-[#121212] font-semibold shadow-md shadow-emerald-500/20'
                : 'bg-[#181818] text-[#898989] hover:text-[#fafafa] border border-[#2e2e2e]'
            }`}
          >
            <WizardMediaSlotRenderer
              slot={WIZARD_MEDIA_ASSETS.tierIcons.budget}
              className="w-4 h-4 shrink-0"
              fallbackIcon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              }
            />
            <span>Protege tu bolsillo</span>
            <span className="font-mono text-[11px] opacity-80">({budgetCount})</span>
          </button>
        )}

        {balancedCount > 0 && (
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              setActiveTierFilter('balanced');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-medium cursor-pointer flex items-center gap-2 ${
              activeTierFilter === 'balanced'
                ? 'bg-cyan-500 text-[#121212] font-semibold shadow-md shadow-cyan-500/20'
                : 'bg-[#181818] text-[#898989] hover:text-[#fafafa] border border-[#2e2e2e]'
            }`}
          >
            <WizardMediaSlotRenderer
              slot={WIZARD_MEDIA_ASSETS.tierIcons.balanced}
              className="w-4 h-4 shrink-0"
              fallbackIcon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              }
            />
            <span>Alto Rendimiento</span>
            <span className="font-mono text-[11px] opacity-80">({balancedCount})</span>
          </button>
        )}

        {formula1Count > 0 && (
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              setActiveTierFilter('formula1');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-medium cursor-pointer flex items-center gap-2 ${
              activeTierFilter === 'formula1'
                ? 'bg-purple-500 text-white font-semibold shadow-md shadow-purple-500/20'
                : 'bg-[#181818] text-[#898989] hover:text-[#fafafa] border border-[#2e2e2e]'
            }`}
          >
            <WizardMediaSlotRenderer
              slot={WIZARD_MEDIA_ASSETS.tierIcons.formula1}
              className="w-4 h-4 shrink-0"
              fallbackIcon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                </svg>
              }
            />
            <span>Fórmula 1 — Máxima Potencia</span>
            <span className="font-mono text-[11px] opacity-80">({formula1Count})</span>
          </button>
        )}
      </div>

      {/* Grid de Propuestas */}
      <div ref={gridRef} className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredProposals.map((proposal) => {
          const tierBorderColor =
            proposal.tier === 'budget'
              ? 'border-emerald-500/30 hover:border-emerald-500'
              : proposal.tier === 'balanced'
                ? 'border-cyan-500/30 hover:border-cyan-500'
                : 'border-purple-500/30 hover:border-purple-500';

          const tierBadgeColor =
            proposal.tier === 'budget'
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : proposal.tier === 'balanced'
                ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
                : 'bg-purple-500/10 text-purple-400 border-purple-500/30';

          return (
            <div
              key={proposal.id}
              data-proposal-card="true"
              onMouseEnter={(e) => animateCardLift(e.currentTarget, -4)}
              onMouseLeave={(e) => animateCardLift(e.currentTarget, 0)}
              className={`p-6 rounded-2xl bg-[#161616] border ${tierBorderColor} flex flex-col justify-between gap-6 shadow-xl`}
            >
              <div className="space-y-5">
                {/* 1. Cabecera */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full border ${tierBadgeColor}`}>
                      {proposal.tierLabel}
                    </span>
                    {proposal.badge && (
                      <span className="text-[10px] font-medium text-[#fafafa] bg-[#222] px-2 py-0.5 rounded-md border border-[#333]">
                        {proposal.badge}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-lg font-bold text-[#fafafa] leading-snug">
                      {proposal.title}
                    </h3>
                    <p className="text-xs text-[#898989] leading-relaxed">
                      {proposal.subtitle}
                    </p>
                  </div>
                </div>

                {/* 2. Precio y Target */}
                <div className="py-3.5 border-y border-[#242424] flex items-end justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-mono tracking-wider text-[#737373] block">
                      Rendimiento
                    </span>
                    <span className="text-xs font-semibold text-[#e5e5e5] block">
                      {proposal.performanceTarget}
                    </span>
                  </div>

                  <div className="text-right space-y-1">
                    <span className="text-[10px] uppercase font-mono tracking-wider text-[#737373] block">
                      Total Estimado
                    </span>
                    <div className="flex items-baseline justify-end gap-1">
                      <span className="text-2xl font-extrabold font-mono text-[#3ecf8e] tracking-tight">
                        ${proposal.totalPriceUsd.toFixed(2)}
                      </span>
                      <span className="text-[11px] font-mono text-[#898989]">USD</span>
                    </div>
                  </div>
                </div>

                {/* 3. Lista Vertical Flotante de Componentes */}
                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase text-[#666] tracking-widest block">
                    Componentes Principales
                  </span>

                  <div className="divide-y divide-[#222222]">
                    {proposal.build.cpu && (
                      <div className="py-2.5 flex items-center gap-3">
                        {proposal.build.cpu.stillImage ? (
                          <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#2e2e2e] bg-[#181818] shrink-0 flex items-center justify-center">
                            <img
                              src={proposal.build.cpu.stillImage}
                              alt="CPU"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <span className="w-8 text-[10px] font-mono font-bold text-[#3ecf8e] shrink-0">
                            CPU
                          </span>
                        )}
                        <div className="flex-1 min-w-0 space-y-1">
                          <span className="text-[10px] font-mono uppercase text-[#737373] block leading-none">
                            Procesador
                          </span>
                          <p className="text-xs font-medium text-[#fafafa] leading-snug">
                            {proposal.build.cpu.name}{' '}
                            <span className="text-[#3ecf8e] text-[11px] font-normal">
                              ({getComponentBenefit('cpu', proposal.build.cpu)})
                            </span>
                          </p>
                        </div>
                      </div>
                    )}

                    {proposal.build.gpu ? (
                      <div className="py-2.5 flex items-center gap-3">
                        {proposal.build.gpu.stillImage ? (
                          <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#2e2e2e] bg-[#181818] shrink-0 flex items-center justify-center">
                            <img
                              src={proposal.build.gpu.stillImage}
                              alt="GPU"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <span className="w-8 text-[10px] font-mono font-bold text-[#3ecf8e] shrink-0">
                            GPU
                          </span>
                        )}
                        <div className="flex-1 min-w-0 space-y-1">
                          <span className="text-[10px] font-mono uppercase text-[#737373] block leading-none">
                            Gráfica Dedicada
                          </span>
                          <p className="text-xs font-medium text-[#fafafa] leading-snug">
                            {proposal.build.gpu.name}{' '}
                            <span className="text-[#3ecf8e] text-[11px] font-normal">
                              ({getComponentBenefit('gpu', proposal.build.gpu)})
                            </span>
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="py-2.5 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg border border-[#2e2e2e] bg-[#181818] shrink-0 flex items-center justify-center text-[10px] font-mono font-bold text-[#3ecf8e]">
                          iGPU
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <span className="text-[10px] font-mono uppercase text-[#737373] block leading-none">
                            Gráficos
                          </span>
                          <p className="text-xs font-medium text-[#fafafa] leading-snug">
                            Gráficos Integrados en CPU{' '}
                            <span className="text-[#3ecf8e] text-[11px] font-normal">
                              (Ahorro total y video HD)
                            </span>
                          </p>
                        </div>
                      </div>
                    )}

                    {proposal.build.ram && (
                      <div className="py-2.5 flex items-center gap-3">
                        <span className="w-8 text-[10px] font-mono font-bold text-[#3ecf8e] shrink-0">
                          RAM
                        </span>
                        <div className="flex-1 min-w-0 space-y-1">
                          <span className="text-[10px] font-mono uppercase text-[#737373] block leading-none">
                            Memoria
                          </span>
                          <p className="text-xs font-medium text-[#fafafa] leading-snug">
                            {proposal.build.ram.name}{' '}
                            <span className="text-[#3ecf8e] text-[11px] font-normal">
                              ({getComponentBenefit('ram', proposal.build.ram)})
                            </span>
                          </p>
                        </div>
                      </div>
                    )}

                    {proposal.build.storage && (
                      <div className="py-2.5 flex items-center gap-3">
                        <span className="w-8 text-[10px] font-mono font-bold text-[#3ecf8e] shrink-0">
                          SSD
                        </span>
                        <div className="flex-1 min-w-0 space-y-1">
                          <span className="text-[10px] font-mono uppercase text-[#737373] block leading-none">
                            Almacenamiento
                          </span>
                          <p className="text-xs font-medium text-[#fafafa] leading-snug">
                            {proposal.build.storage.name}{' '}
                            <span className="text-[#3ecf8e] text-[11px] font-normal">
                              ({getComponentBenefit('storage', proposal.build.storage)})
                            </span>
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 4. Explicación editorial flotante */}
                <p className="text-xs text-[#9ca3af] leading-relaxed pl-3.5 border-l-2 border-[#3ecf8e]/40">
                  {proposal.aiExplanation}
                </p>
              </div>

              {/* 5. Botones de acción */}
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    onSelectProposal(proposal, 'summary');
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#3ecf8e] hover:bg-[#3ecf8e]/90 text-[#121212] font-semibold text-xs cursor-pointer shadow-lg shadow-[#3ecf8e]/15 flex items-center justify-center gap-2"
                >
                  <span>Ver Ficha Técnica y Cotización</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    onSelectProposal(proposal, 'builder');
                  }}
                  className="w-full py-2 px-4 rounded-xl bg-[#202020] hover:bg-[#272727] text-xs text-[#b4b4b4] hover:text-[#fafafa] font-medium cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5 text-[#898989]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span>Personalizar piezas en el Armador</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};