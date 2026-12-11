import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { soundEffects } from '../../utils/soundEffects';
import { WIZARD_MEDIA_ASSETS } from './wizardMediaConfig';
import { WizardMediaSlotRenderer } from './WizardMediaSlotRenderer';
import {
  CpuBrandPreference,
  PrimaryUsage,
  SizePreference,
  WizardAnswers,
} from './wizardTypes';

interface WizardStepContentProps {
  currentStep: number;
  answers: WizardAnswers;
  onChangeAnswer: <K extends keyof WizardAnswers>(key: K, value: WizardAnswers[K]) => void;
}

function pulseElement(el: HTMLElement | null, scalePeak = 1.02) {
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

/**
 * Controla mediante Web Animations API la transición del fondo con degradado
 * para las tarjetas de tamaño de gabinete únicamente cuando están seleccionadas.
 */
function syncCaseGradientBackdrop(
  container: HTMLElement | null,
  selectedSize: SizePreference,
) {
  if (!container) return;
  const cards = Array.from(
    container.querySelectorAll<HTMLElement>('[data-case-size-id]'),
  );

  cards.forEach((card) => {
    const id = card.getAttribute('data-case-size-id') as SizePreference | null;
    const backdrop = card.querySelector<HTMLElement>('[data-case-backdrop="true"]');
    if (!backdrop || !id) return;

    const isSelected = id === selectedSize;
    backdrop.getAnimations().forEach((anim) => anim.cancel());

    if (typeof backdrop.animate === 'function') {
      backdrop.animate(
        isSelected
          ? [
              { opacity: 0, transform: 'scale(1.06)' },
              { opacity: 1, transform: 'scale(1)' },
            ]
          : [
              { opacity: 1, transform: 'scale(1)' },
              { opacity: 0, transform: 'scale(1.04)' },
            ],
        {
          duration: 380,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        },
      );
    } else {
      backdrop.style.opacity = isSelected ? '1' : '0';
    }
  });
}

export const WizardStepContent: React.FC<WizardStepContentProps> = ({
  currentStep,
  answers,
  onChangeAnswer,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const budgetValueRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    const root = containerRef.current;
    if (!root || typeof root.animate !== 'function') return;

    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-step-item="true"]'));
    items.forEach((item, index) => {
      item.getAnimations().forEach((anim) => anim.cancel());
      item.animate(
        [
          { opacity: 0, transform: 'translateY(12px)' },
          { opacity: 1, transform: 'translateY(0px)' },
        ],
        {
          duration: 260,
          delay: Math.min(index * 45, 220),
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'both',
        },
      );
    });
  }, [currentStep]);

  useEffect(() => {
    if (currentStep !== 2) return;
    pulseElement(budgetValueRef.current, 1.05);
  }, [answers.budgetMaxUsd, currentStep]);

  useLayoutEffect(() => {
    if (currentStep !== 4) return;
    syncCaseGradientBackdrop(containerRef.current, answers.sizePreference);
  }, [currentStep, answers.sizePreference]);

  // PASO 1: Uso principal (Sin emojis -> Iconos animados de Flaticon)
  if (currentStep === 1) {
    const options: {
      id: PrimaryUsage;
      title: string;
      desc: string;
      fallbackSvg: React.ReactNode;
    }[] = [
      {
        id: 'gaming',
        title: 'Gaming y Entretenimiento',
        desc: 'Títulos competitivos, AAA en 1080p/1440p/4K y streaming fluido.',
        fallbackSvg: (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
          </svg>
        ),
      },
      {
        id: 'work',
        title: 'Oficina, Estudio y Multitarea',
        desc: 'Navegación intensiva, Excel pesado, videollamadas y respuesta instantánea.',
        fallbackSvg: (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        ),
      },
      {
        id: 'content_creation',
        title: 'Edición de Video y Diseño 3D',
        desc: 'Premiere, After Effects, Blender, arquitectura y renderizado acelerado.',
        fallbackSvg: (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
          </svg>
        ),
      },
      {
        id: 'coding_ai',
        title: 'Programación e Inteligencia Artificial',
        desc: 'Contenedores, compilación veloz, modelos locales y alta capacidad de RAM.',
        fallbackSvg: (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
          </svg>
        ),
      },
    ];

    return (
      <div ref={containerRef} className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-medium text-[#fafafa] leading-snug">
            1. ¿Cuál será el uso principal de tu PC?
          </h2>
          <p className="text-xs text-[#898989] leading-relaxed">
            Elegí el enfoque principal para priorizar procesador, gráfica o memoria.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {options.map((opt) => {
            const active = answers.primaryUsage === opt.id;
            const mediaSlot = WIZARD_MEDIA_ASSETS.primaryUsageIcons[opt.id];

            return (
              <button
                key={opt.id}
                type="button"
                data-step-item="true"
                onClick={(e) => {
                  soundEffects.playClick();
                  pulseElement(e.currentTarget, 1.015);
                  onChangeAnswer('primaryUsage', opt.id);
                }}
                className={`h-full p-5 sm:p-6 rounded-2xl border text-left cursor-pointer flex flex-col justify-between gap-4 ${
                  active
                    ? 'bg-[#1b2f25] border-[#3ecf8e] shadow-lg shadow-[#3ecf8e]/10'
                    : 'bg-[#161616] border-[#262626] hover:border-[#3a3a3a]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden p-1.5 ${
                      active
                        ? 'bg-[#12221a] border-[#3ecf8e]/40'
                        : 'bg-[#1e1e1e] border-[#2e2e2e]'
                    }`}
                  >
                    <WizardMediaSlotRenderer
                      slot={mediaSlot}
                      className="w-full h-full flex items-center justify-center"
                      fallbackIcon={opt.fallbackSvg}
                    />
                  </div>

                  <span
                    className={`text-[10px] font-mono uppercase px-2.5 py-1 rounded-full shrink-0 ${
                      active
                        ? 'bg-[#3ecf8e]/20 text-[#3ecf8e] border border-[#3ecf8e]/30'
                        : 'bg-[#202020] text-[#737373] border border-[#2a2a2a]'
                    }`}
                  >
                    {active ? 'Seleccionado' : 'Elegir'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-sm sm:text-base font-semibold text-[#fafafa] leading-snug">
                    {opt.title}
                  </h3>
                  <p className="text-xs text-[#898989] leading-relaxed">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // PASO 2: Presupuesto máximo
  if (currentStep === 2) {
    const presets = [550, 850, 1300, 2000, 3500];
    return (
      <div ref={containerRef} className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-medium text-[#fafafa] leading-snug">
            2. ¿Cuál es tu presupuesto máximo estimado?
          </h2>
          <p className="text-xs text-[#898989] leading-relaxed">
            Ninguna propuesta superará este tope en USD.
          </p>
        </div>

        <div
          data-step-item="true"
          className="p-5 sm:p-6 rounded-2xl bg-[#161616] border border-[#262626] space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[#242424]">
            <span className="text-xs text-[#898989] font-mono uppercase tracking-wider">
              Tope seleccionado
            </span>
            <span
              ref={budgetValueRef}
              className="text-2xl sm:text-3xl font-bold font-mono text-[#3ecf8e] inline-block"
            >
              ${answers.budgetMaxUsd} USD
            </span>
          </div>

          <div className="space-y-2.5">
            <input
              type="range"
              min={350}
              max={3500}
              step={50}
              value={answers.budgetMaxUsd}
              onChange={(e) => onChangeAnswer('budgetMaxUsd', Number(e.target.value))}
              className="w-full accent-[#3ecf8e] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-[#737373]">
              <span>$350 USD</span>
              <span className="hidden sm:inline">$1.925 USD</span>
              <span>$3.500 USD</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 pt-1">
            {presets.map((val) => (
              <button
                key={val}
                type="button"
                onClick={(e) => {
                  soundEffects.playClick();
                  pulseElement(e.currentTarget, 1.04);
                  onChangeAnswer('budgetMaxUsd', val);
                }}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-mono cursor-pointer text-center ${
                  answers.budgetMaxUsd === val
                    ? 'bg-[#3ecf8e] text-[#121212] font-semibold'
                    : 'bg-[#202020] hover:bg-[#282828] text-[#b4b4b4] border border-[#2e2e2e]'
                }`}
              >
                Hasta ${val}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // PASO 3: Tareas específicas (Tarjetas con slot de imagen Banana arriba y coherencia responsive)
  if (currentStep === 3) {
    const workloads = [
      {
        id: '1080p_competitive',
        label: 'eSports / 1080p +144Hz',
        caption: 'Alta tasa de refresco y baja latencia',
      },
      {
        id: '1440p_ultra',
        label: 'AAA en 1440p / 4K Ultra',
        caption: 'Ray Tracing y texturas al máximo',
      },
      {
        id: 'streaming',
        label: 'Streaming / OBS en vivo',
        caption: 'Codificación dedicada sin caída de FPS',
      },
      {
        id: 'video_4k',
        label: 'Edición de Video / 3D',
        caption: 'Timeline fluido y aceleración por GPU',
      },
      {
        id: 'dev_docker',
        label: 'Código / VMs / Docker',
        caption: 'Compilación rápida y múltiples entornos',
      },
      {
        id: 'office_light',
        label: 'Oficina / Navegación rápida',
        caption: 'Respuesta ágil y bajo consumo diario',
      },
    ];

    const toggleWorkload = (id: string, target: HTMLElement) => {
      soundEffects.playClick();
      pulseElement(target, 1.02);
      const exists = answers.specificWorkloads.includes(id);
      const next = exists
        ? answers.specificWorkloads.filter((w) => w !== id)
        : [...answers.specificWorkloads, id];
      onChangeAnswer('specificWorkloads', next.length > 0 ? next : [id]);
    };

    return (
      <div ref={containerRef} className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-medium text-[#fafafa] leading-snug">
            3. ¿Qué tareas específicas vas a correr?
          </h2>
          <p className="text-xs text-[#898989] leading-relaxed">
            Podés seleccionar una o varias opciones.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {workloads.map((w) => {
            const active = answers.specificWorkloads.includes(w.id);
            const mediaSlot = WIZARD_MEDIA_ASSETS.workloadImages[w.id];

            return (
              <button
                key={w.id}
                type="button"
                data-step-item="true"
                onClick={(e) => toggleWorkload(w.id, e.currentTarget)}
                className={`h-full rounded-2xl border text-left cursor-pointer overflow-hidden flex flex-col justify-between ${
                  active
                    ? 'bg-[#1b2f25] border-[#3ecf8e] shadow-lg shadow-[#3ecf8e]/10'
                    : 'bg-[#161616] border-[#262626] hover:border-[#3a3a3a]'
                }`}
              >
                {/* Slot de imagen ilustrativa (16:9 consistente en todas las tarjetas) */}
                <div className="w-full aspect-video bg-[#111111] border-b border-[#242424] relative overflow-hidden">
                  {mediaSlot && (
                    <WizardMediaSlotRenderer
                      slot={mediaSlot}
                      className="w-full h-full"
                      mediaClassName="w-full h-full object-cover"
                      fallbackLabel="Slot Imagen Banana"
                    />
                  )}
                  <span
                    className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold border ${
                      active
                        ? 'bg-[#3ecf8e] text-[#121212] border-[#3ecf8e]'
                        : 'bg-[#161616]/90 text-[#898989] border-[#333333]'
                    }`}
                  >
                    {active ? '✓' : '+'}
                  </span>
                </div>

                {/* Bloque de texto inferior uniforme */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-1.5">
                  <h3 className="text-xs sm:text-sm font-semibold text-[#fafafa] leading-snug">
                    {w.label}
                  </h3>
                  <p className="text-[11px] text-[#898989] leading-relaxed">
                    {w.caption}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // PASO 4: Tamaño de gabinete (Efecto transitorio JS con degradado de imagen de fondo al seleccionar)
  if (currentStep === 4) {
    const sizes: {
      id: SizePreference;
      title: string;
      tag: string;
      desc: string;
    }[] = [
      {
        id: 'compact',
        title: 'Compacto (Micro-ATX)',
        tag: 'Ahorro de espacio',
        desc: 'Ocupa menos espacio en el escritorio manteniendo gran ventilación.',
      },
      {
        id: 'standard',
        title: 'Estándar (ATX Mid-Tower)',
        tag: 'Equilibrio ideal',
        desc: 'El balance clásico: fácil de ampliar, buen flujo de aire y espacio amplio.',
      },
      {
        id: 'full_tower',
        title: 'Exhibición / Torre Amplia',
        tag: 'Máximo flujo y espacio',
        desc: 'Pensado para GPUs gigantes de 3 ventiladores y refrigeración líquida.',
      },
    ];

    return (
      <div ref={containerRef} className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-medium text-[#fafafa] leading-snug">
            4. ¿Qué tamaño de gabinete preferís?
          </h2>
          <p className="text-xs text-[#898989] leading-relaxed">
            Filtramos tarjetas madre y chasis compatibles con tu espacio físico.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {sizes.map((s) => {
            const active = answers.sizePreference === s.id;
            const bgMediaSlot = WIZARD_MEDIA_ASSETS.caseSizeBackgrounds[s.id];

            return (
              <button
                key={s.id}
                type="button"
                data-step-item="true"
                data-case-size-id={s.id}
                onClick={(e) => {
                  soundEffects.playClick();
                  pulseElement(e.currentTarget, 1.015);
                  onChangeAnswer('sizePreference', s.id);
                }}
                className={`relative overflow-hidden h-full min-h-[190px] p-5 sm:p-6 rounded-2xl border text-left cursor-pointer flex flex-col justify-between gap-4 ${
                  active
                    ? 'bg-[#16241d] border-[#3ecf8e] shadow-lg shadow-[#3ecf8e]/15'
                    : 'bg-[#161616] border-[#262626] hover:border-[#3a3a3a]'
                }`}
              >
                {/* Capa de fondo con imagen + degradado controlada por JS al seleccionar */}
                <div
                  data-case-backdrop="true"
                  aria-hidden="true"
                  style={{ opacity: active ? 1 : 0 }}
                  className="pointer-events-none absolute inset-0 z-0"
                >
                  <WizardMediaSlotRenderer
                    slot={bgMediaSlot}
                    className="w-full h-full"
                    mediaClassName="w-full h-full object-cover opacity-35"
                    fallbackIcon={<span />}
                  />
                  {/* Degradado en capas para garantizar contraste y lectura impecable */}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(155deg, rgba(22, 36, 29, 0.94) 18%, rgba(22, 36, 29, 0.76) 58%, rgba(62, 207, 142, 0.22) 100%)',
                    }}
                  />
                </div>

                {/* Contenido superior coherente */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                      active
                        ? 'bg-[#3ecf8e]/20 text-[#3ecf8e] border-[#3ecf8e]/40'
                        : 'bg-[#202020] text-[#898989] border-[#2e2e2e]'
                    }`}
                  >
                    {s.tag}
                  </span>

                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                      active
                        ? 'bg-[#3ecf8e] text-[#121212]'
                        : 'bg-[#222222] text-[#666]'
                    }`}
                  >
                    {active ? '✓' : ''}
                  </span>
                </div>

                {/* Bloque de título y descripción abajo */}
                <div className="relative z-10 space-y-1.5">
                  <h3 className="text-sm sm:text-base font-semibold text-[#fafafa] leading-snug">
                    {s.title}
                  </h3>
                  <p className="text-xs text-[#b4b4b4] leading-relaxed">{s.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // PASO 5: Marca de procesador (Imágenes oficiales de marca AMD / Intel / Mixto)
  if (currentStep === 5) {
    const brands: {
      id: CpuBrandPreference;
      title: string;
      desc: string;
      badge: string;
    }[] = [
      {
        id: 'any',
        title: 'Sin preferencia',
        badge: 'Mejor calidad / precio',
        desc: 'Comparamos AMD e Intel para darte el máximo rendimiento en tu rango.',
      },
      {
        id: 'amd',
        title: 'AMD Ryzen',
        badge: 'Plataforma AM4 / AM5',
        desc: 'Excelente eficiencia energética y plataforma AM5 preparada para futuras generaciones.',
      },
      {
        id: 'intel',
        title: 'Intel Core',
        badge: 'Arquitectura Híbrida',
        desc: 'Gran potencia híbrida en multitarea y amplia compatibilidad DDR4/DDR5.',
      },
    ];

    return (
      <div ref={containerRef} className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-medium text-[#fafafa] leading-snug">
            5. ¿Tenés preferencia de marca en procesador?
          </h2>
          <p className="text-xs text-[#898989] leading-relaxed">
            Si elegís "Sin preferencia", priorizamos el mejor costo-beneficio disponible.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {brands.map((b) => {
            const active = answers.cpuBrandPreference === b.id;
            const logoSlot = WIZARD_MEDIA_ASSETS.cpuBrandLogos[b.id];

            return (
              <button
                key={b.id}
                type="button"
                data-step-item="true"
                onClick={(e) => {
                  soundEffects.playClick();
                  pulseElement(e.currentTarget, 1.015);
                  onChangeAnswer('cpuBrandPreference', b.id);
                }}
                className={`h-full p-5 sm:p-6 rounded-2xl border text-left cursor-pointer flex flex-col justify-between gap-4 ${
                  active
                    ? 'bg-[#1b2f25] border-[#3ecf8e] shadow-lg shadow-[#3ecf8e]/10'
                    : 'bg-[#161616] border-[#262626] hover:border-[#3a3a3a]'
                }`}
              >
                {/* Contenedor de imagen de marca uniforme */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full border ${
                        active
                          ? 'bg-[#3ecf8e]/15 text-[#3ecf8e] border-[#3ecf8e]/30'
                          : 'bg-[#202020] text-[#898989] border-[#2e2e2e]'
                      }`}
                    >
                      {b.badge}
                    </span>
                    {active && <span className="text-[#3ecf8e] text-xs font-bold">✓</span>}
                  </div>

                  <div className="w-full h-24 rounded-xl bg-[#111111] border border-[#242424] overflow-hidden flex items-center justify-center p-3">
                    <WizardMediaSlotRenderer
                      slot={logoSlot}
                      className="w-full h-full flex items-center justify-center"
                      mediaClassName="max-h-full max-w-full object-contain"
                      fallbackLabel={b.title}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-sm sm:text-base font-semibold text-[#fafafa] leading-snug">
                    {b.title}
                  </h3>
                  <p className="text-xs text-[#898989] leading-relaxed">{b.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // PASO 6: Modalidad de entrega (Iconos animados de Flaticon + cards alineadas)
  if (currentStep === 6) {
    return (
      <div ref={containerRef} className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl font-medium text-[#fafafa] leading-snug">
            6. ¿Cómo querés recibir tu equipo?
          </h2>
          <p className="text-xs text-[#898989] leading-relaxed">
            Podés pedirla armada y testeada en taller o recibir las piezas selladas.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <button
            type="button"
            data-step-item="true"
            onClick={(e) => {
              soundEffects.playClick();
              pulseElement(e.currentTarget, 1.012);
              onChangeAnswer('assemblyService', true);
            }}
            className={`lg:col-span-7 h-full p-5 sm:p-6 rounded-2xl border text-left cursor-pointer relative overflow-hidden flex flex-col justify-between gap-5 ${
              answers.assemblyService
                ? 'bg-[#1b2f25] border-[#3ecf8e] shadow-lg shadow-[#3ecf8e]/10'
                : 'bg-[#161616] border-[#262626] hover:border-[#3a3a3a] hover:bg-[#1a1a1a]'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] font-mono uppercase tracking-wider bg-[#3ecf8e]/15 text-[#3ecf8e] border border-[#3ecf8e]/30 px-2.5 py-1 rounded-full">
                  Recomendado • Listo para Usar
                </span>

                <div className="w-11 h-11 rounded-xl bg-[#12221a] border border-[#3ecf8e]/30 p-1.5 flex items-center justify-center shrink-0">
                  <WizardMediaSlotRenderer
                    slot={WIZARD_MEDIA_ASSETS.deliveryIcons.assembled}
                    className="w-full h-full flex items-center justify-center"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-semibold text-[#fafafa] leading-snug">
                  Enchufar y jugar (Armada y testeada)
                </h3>
                <p className="text-xs text-[#b4b4b4] leading-relaxed">
                  Evitá riesgos de montaje o incompatibilidades. Nuestros técnicos la dejan lista en taller:
                </p>
              </div>

              <ul className="space-y-2 text-xs text-[#d4d4d4]">
                <li className="flex items-center gap-2">
                  <span className="text-[#3ecf8e] font-bold">✓</span>
                  <span>Gestión profesional de cables y flujo de aire</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#3ecf8e] font-bold">✓</span>
                  <span>Actualización de BIOS y drivers críticos</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#3ecf8e] font-bold">✓</span>
                  <span>Test de estrés y temperaturas bajo carga real</span>
                </li>
              </ul>
            </div>

            <div className="pt-3.5 border-t border-[#3ecf8e]/20 flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-[#3ecf8e]">
                Garantía de ensamblaje incluida
              </span>
              <div className="text-right shrink-0">
                <span className="text-xs text-[#898989] mr-1">Solo</span>
                <span className="text-base font-extrabold font-mono text-[#fafafa]">
                  +$10 USD
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            data-step-item="true"
            onClick={(e) => {
              soundEffects.playClick();
              pulseElement(e.currentTarget, 1.012);
              onChangeAnswer('assemblyService', false);
            }}
            className={`lg:col-span-5 h-full p-5 sm:p-6 rounded-2xl border text-left cursor-pointer relative overflow-hidden flex flex-col justify-between gap-5 ${
              !answers.assemblyService
                ? 'bg-[#1b2f25] border-[#3ecf8e] shadow-lg shadow-[#3ecf8e]/10'
                : 'bg-[#161616] border-[#262626] hover:border-[#3a3a3a] hover:bg-[#1a1a1a]'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] font-mono uppercase tracking-wider bg-[#222] text-[#898989] px-2.5 py-1 rounded-full">
                  DIY / Experto
                </span>

                <div className="w-11 h-11 rounded-xl bg-[#1e1e1e] border border-[#2e2e2e] p-1.5 flex items-center justify-center shrink-0">
                  <WizardMediaSlotRenderer
                    slot={WIZARD_MEDIA_ASSETS.deliveryIcons.diyBoxed}
                    className="w-full h-full flex items-center justify-center"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-semibold text-[#e5e5e5] leading-snug">
                  Piezas selladas en caja
                </h3>
                <p className="text-xs text-[#898989] leading-relaxed">
                  Recibís cada componente cerrado de fábrica con sus manuales y precintos para armarla vos mismo desde cero.
                </p>
              </div>
            </div>

            <div className="pt-3.5 border-t border-[#262626] flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-[#737373]">
                Sin servicio técnico
              </span>
              <span className="text-sm font-mono font-semibold text-[#a3a3a3] shrink-0">
                $0 USD
              </span>
            </div>
          </button>
        </div>
      </div>
    );
  }

  return null;
};