import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { ActivePage, BuildConfiguration, ComponentCategory } from '../../types/pcBuilder';
import { CATEGORY_INFO } from '../../data/componentsData';
import { soundEffects } from '../../utils/soundEffects';

interface GuidePageProps {
  build: BuildConfiguration;
  onNavigate: (page: ActivePage) => void;
}

interface GuideStep {
  id: string;
  category: ComponentCategory;
  title: string;
  duration: string;
  intro: string;
  tasks: string[];
  tip: string;
}

const STORAGE_KEY = 'rigbuilder-guide-progress-v1';

const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'preparar',
    category: 'case',
    title: 'Prepará el gabinete y la mesa',
    duration: '10 min',
    intro:
      'Abrí el panel lateral del gabinete y dejá a mano el destornillador, la pulsera antiestática y los tornillos que vienen con el chasis.',
    tasks: [
      'Trabajá sobre una mesa firme, con buena luz y sin alfombra.',
      'Tocá el metal del gabinete antes de manipular piezas.',
      'Separá los tornillos por tipo para no perderte.',
    ],
    tip: 'Si no tenés pulsera antiestática, descargá la estática tocando el chasis enchufado pero apagado.',
  },
  {
    id: 'cpu',
    category: 'cpu',
    title: 'Instalá el procesador',
    duration: '10 min',
    intro:
      'El procesador entra en una sola posición. Buscá la marca triangular del socket y hacela coincidir con la esquina dorada del CPU.',
    tasks: [
      'Abrí el seguro del socket sin forzar la palanca.',
      'Bajá el CPU en vertical, sin arrastrarlo.',
      'Cerrá el seguro cuando la pieza esté apoyada por completo.',
    ],
    tip: 'Nunca toques los pines del socket ni la cara inferior del procesador.',
  },
  {
    id: 'cooler',
    category: 'cooler',
    title: 'Colocá el enfriador',
    duration: '15 min',
    intro:
      'Aplicá pasta térmica en el centro del procesador y montá el disipador siguiendo el patrón de tornillos del fabricante.',
    tasks: [
      'Poné una porción de pasta del tamaño de un poroto.',
      'Apoyá el disipador y ajustá los tornillos en cruz.',
      'Conectá el cable del ventilador al header CPU_FAN.',
    ],
    tip: 'Ajustá de a poco: apretar de más puede dañar la placa y de menos deja al CPU sin contacto.',
  },
  {
    id: 'ram',
    category: 'ram',
    title: 'Insertá la memoria RAM',
    duration: '5 min',
    intro:
      'Abrí las pestañas de los slots y alineá la muesca de cada módulo. La RAM entra con un clic firme en los extremos.',
    tasks: [
      'Usá los slots 2 y 4 si tu placa tiene cuatro.',
      'Presioná hasta escuchar el clic de las pestañas.',
      'Verificá que ambos extremos queden parejos.',
    ],
    tip: 'Si no baja, no la fuerces: está al revés o es otro tipo de memoria (DDR4 vs DDR5).',
  },
  {
    id: 'motherboard',
    category: 'motherboard',
    title: 'Montá la placa en el gabinete',
    duration: '15 min',
    intro:
      'Colocá los separadores en el chasis, apoyá la placa sobre ellos y atornillá sin apretar de más.',
    tasks: [
      'Contá los separadores según el factor de forma de tu placa.',
      'Alineá los puertos traseros con la chapa del gabinete.',
      'Atornillá en cruz y conectá el panel frontal.',
    ],
    tip: 'Antes de atornillar, revisá que no quede ningún separador suelto debajo de la placa.',
  },
  {
    id: 'storage',
    category: 'storage',
    title: 'Instalá el almacenamiento',
    duration: '5 min',
    intro:
      'Para un SSD M.2, retirá el tornillo del slot, insertá la unidad en diagonal y volvé a fijarla con el tornillo.',
    tasks: [
      'Insertá el M.2 hasta el fondo del slot.',
      'Fijá el extremo con el tornillo o clip del fabricante.',
      'Si usás SSD SATA, conectá datos y alimentación.',
    ],
    tip: 'El M.2 solo entra en un sentido: la muesca debe coincidir con la llave del slot.',
  },
  {
    id: 'gpu',
    category: 'gpu',
    title: 'Colocá la tarjeta de video',
    duration: '10 min',
    intro:
      'Retirá las tapas PCIe necesarias, abrí el seguro del slot principal y encastrá la GPU hasta que haga clic.',
    tasks: [
      'Usá el slot PCIe x16 más cercano al procesador.',
      'Atornillá la chapa de la GPU al gabinete.',
      'Conectá los cables de alimentación PCIe que pida la tarjeta.',
    ],
    tip: 'Escuchá el clic del seguro: si no encaja, revisá que la chapa no choque con el chasis.',
  },
  {
    id: 'psu',
    category: 'psu',
    title: 'Conectá la fuente y encendé',
    duration: '20 min',
    intro:
      'Colocá la fuente en su bahía, pasá los cables por detrás y conectá placa, CPU, GPU y discos.',
    tasks: [
      'Conectá el cable de 24 pines y el de CPU de 8 pines.',
      'Sumá los PCIe de la GPU y los SATA de los discos.',
      'Revisá todo dos veces antes de enchufar a la pared.',
    ],
    tip: 'Si al encender no pasa nada, verificá el switch de la fuente y el botón del panel frontal.',
  },
];

const loadProgress = (): boolean[] => {
  if (typeof window === 'undefined') return GUIDE_STEPS.map(() => false);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return GUIDE_STEPS.map(() => false);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return GUIDE_STEPS.map(() => false);
    return GUIDE_STEPS.map((_, index) => Boolean(parsed[index]));
  } catch {
    return GUIDE_STEPS.map(() => false);
  }
};

export const GuidePage: React.FC<GuidePageProps> = ({ build, onNavigate }) => {
  const [completed, setCompleted] = useState<boolean[]>(loadProgress);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const stepRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const celebratedRef = useRef<boolean>(false);

  const doneCount = completed.filter(Boolean).length;
  const progress = Math.round((doneCount / GUIDE_STEPS.length) * 100);
  const activeStep = GUIDE_STEPS[activeIndex];
  const activeCategory = activeStep.category;
  const isComplete = doneCount === GUIDE_STEPS.length;

  const installedCount = useMemo(
    () => GUIDE_STEPS.filter((step) => Boolean(build[step.category])).length,
    [build],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
    } catch {
      // El progreso simplemente no persiste si el navegador lo bloquea.
    }
  }, [completed]);

  useEffect(() => {
    if (!isComplete || celebratedRef.current) return;
    celebratedRef.current = true;
    soundEffects.playSuccessChime();
    confetti({
      particleCount: 90,
      spread: 70,
      origin: { y: 0.7 },
      colors: ['#3ecf8e', '#fafafa', '#1f4b37'],
    });
  }, [isComplete]);

  const scrollToStep = (index: number) => {
    setActiveIndex(index);
    soundEffects.playClick();
    stepRefs.current[index]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const toggleStep = (index: number) => {
    setCompleted((prev) => {
      const next = [...prev];
      next[index] = !next[index];
      return next;
    });
    if (!completed[index]) {
      soundEffects.playSuccessChime();
      const nextIncomplete = GUIDE_STEPS.findIndex((_, i) => i !== index && !completed[i]);
      if (nextIncomplete !== -1) setActiveIndex(nextIncomplete);
    } else {
      setActiveIndex(index);
    }
  };

  const resetProgress = () => {
    setCompleted(GUIDE_STEPS.map(() => false));
    setActiveIndex(0);
    celebratedRef.current = false;
    soundEffects.playClick();
  };

  const zoneProps = (category: ComponentCategory) => {
    const isActive = activeCategory === category;
    return {
      fill: isActive ? 'rgba(62, 207, 142, 0.22)' : 'rgba(36, 36, 36, 0.7)',
      stroke: isActive ? '#3ecf8e' : '#393939',
      strokeWidth: isActive ? 2 : 1,
      opacity: isActive ? 1 : 0.85,
      className: isActive ? 'od-glow' : '',
    };
  };

  return (
    <div className="w-full py-8 md:py-12">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Encabezado */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#2e2e2e]">
          <div className="space-y-3 max-w-2xl">
            <span className="text-xs font-mono uppercase tracking-wider text-[#3ecf8e] block">
              Guía de ensamble
            </span>
            <h1 className="text-3xl sm:text-4xl font-normal text-[#fafafa] tracking-tight leading-tight">
              De las piezas a la PC encendida
            </h1>
            <p className="text-sm text-[#b4b4b4] leading-relaxed">
              Ocho pasos, en orden, con lo que tenés que hacer en cada uno. Marcá cada paso a medida que
              avanzás: tu progreso queda guardado en este navegador.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="rounded-2xl border border-[#2e2e2e] bg-[#181818] px-4 py-3 min-w-[180px]">
              <div className="flex items-center justify-between text-xs font-mono text-[#898989] mb-2">
                <span>Tu progreso</span>
                <span className="text-[#3ecf8e] font-semibold">{progress}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-[#242424] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#3ecf8e] transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="mt-2 block text-[11px] text-[#898989]">
                {doneCount} de {GUIDE_STEPS.length} pasos completados
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[420px_minmax(0,1fr)] gap-6 items-start">
          {/* Panel de referencia visual */}
          <aside className="lg:sticky lg:top-20 space-y-4">
            <div className="rounded-2xl border border-[#2e2e2e] bg-[#141414] p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono uppercase tracking-wider text-[#898989]">
                  Mapa del ensamble
                </span>
                <span className="text-[11px] text-[#3ecf8e] font-mono">
                  Paso {activeIndex + 1}
                </span>
              </div>

              <svg viewBox="0 0 360 300" className="w-full h-auto" role="img" aria-label={`Mapa del ensamble, paso ${activeIndex + 1}: ${activeStep.title}`}>
                <defs>
                  <radialGradient id="guide-glow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#3ecf8e" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#3ecf8e" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <rect x="8" y="8" width="344" height="284" rx="18" {...zoneProps('case')} strokeDasharray={activeCategory === 'case' ? '0' : '6 5'} />

                <rect x="118" y="28" width="204" height="192" rx="10" {...zoneProps('motherboard')} />

                <rect x="170" y="72" width="54" height="52" rx="6" {...zoneProps('cpu')} />
                <text x="197" y="104" textAnchor="middle" fontSize="11" fontFamily="monospace" fill="#fafafa">CPU</text>

                <circle cx="197" cy="98" r="36" {...zoneProps('cooler')} fill="none" strokeWidth={activeCategory === 'cooler' ? 2 : 1} />
                <circle cx="197" cy="98" r="26" fill="none" stroke={activeCategory === 'cooler' ? '#3ecf8e' : '#2e2e2e'} strokeWidth="1" />

                <rect x="286" y="56" width="11" height="96" rx="3" {...zoneProps('ram')} />
                <rect x="304" y="56" width="11" height="96" rx="3" {...zoneProps('ram')} />

                <rect x="126" y="158" width="188" height="30" rx="6" {...zoneProps('gpu')} />
                <text x="220" y="178" textAnchor="middle" fontSize="11" fontFamily="monospace" fill="#fafafa">GPU</text>

                <rect x="132" y="204" width="86" height="18" rx="4" {...zoneProps('storage')} />

                <rect x="28" y="214" width="88" height="62" rx="8" {...zoneProps('psu')} />
                <text x="72" y="250" textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#fafafa">PSU</text>
              </svg>

              <div className="mt-3 rounded-xl border border-[#2e2e2e] bg-[#181818] p-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-[#1f4b37] text-[#3ecf8e] text-[11px] font-mono flex items-center justify-center shrink-0">
                    {activeIndex + 1}
                  </span>
                  <span className="text-xs font-medium text-[#fafafa] line-clamp-1">{activeStep.title}</span>
                </div>
                <p className="text-[11px] text-[#898989] mt-1.5 leading-relaxed line-clamp-2">{activeStep.tip}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#2e2e2e] bg-[#141414] p-4 space-y-3">
              <span className="text-xs font-mono uppercase tracking-wider text-[#898989] block">
                Tu ensamble actual
              </span>
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#b4b4b4]">Piezas elegidas</span>
                <span className="text-xs font-mono text-[#3ecf8e]">{installedCount} de 8</span>
              </div>
              <div className="flex gap-1">
                {GUIDE_STEPS.map((step) => (
                  <span
                    key={step.id}
                    title={CATEGORY_INFO[step.category].name}
                    className={`h-2 flex-1 rounded-full ${build[step.category] ? 'bg-[#3ecf8e]' : 'bg-[#2e2e2e]'}`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  onNavigate('builder');
                }}
                className="od-press od-focus w-full px-4 py-2.5 rounded-xl bg-[#3ecf8e] hover:bg-[#3ecf8e]/90 text-[#121212] text-xs font-semibold cursor-pointer shadow-lg shadow-[#3ecf8e]/20"
              >
                Volver a mi ensamble
              </button>
            </div>
          </aside>

          {/* Pasos */}
          <div className="space-y-3">
            {GUIDE_STEPS.map((step, index) => {
              const isActive = index === activeIndex;
              const isDone = completed[index];
              const part = build[step.category];

              return (
                <div
                  key={step.id}
                  className={`od-rise rounded-2xl border transition-colors ${
                    isActive
                      ? 'border-[#3ecf8e]/60 bg-[#181818]'
                      : 'border-[#2e2e2e] bg-[#141414]'
                  }`}
                  style={{ animationDelay: `${index * 40}ms` }}
                >
                  <button
                    ref={(el) => {
                      stepRefs.current[index] = el;
                    }}
                    type="button"
                    aria-expanded={isActive}
                    onClick={() => scrollToStep(index)}
                    className="od-focus w-full text-left px-4 sm:px-5 py-4 flex items-center gap-4 cursor-pointer"
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-mono text-sm transition-colors ${
                        isDone
                          ? 'bg-[#1f4b37] text-[#3ecf8e]'
                          : isActive
                          ? 'bg-[#3ecf8e] text-[#121212]'
                          : 'bg-[#242424] text-[#898989]'
                      }`}
                    >
                      {isDone ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        index + 1
                      )}
                    </span>

                    <span className="flex-1 min-w-0">
                      <span className={`block text-sm font-medium ${isDone ? 'text-[#898989] line-through' : 'text-[#fafafa]'}`}>
                        {step.title}
                      </span>
                      <span className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-[#898989] font-mono">{step.duration}</span>
                        {part && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#1f4b37]/60 text-[#3ecf8e] border border-[#3ecf8e]/25 truncate max-w-[180px]">
                            {part.name}
                          </span>
                        )}
                      </span>
                    </span>

                    <span className="text-[11px] font-mono text-[#898989] shrink-0 hidden sm:inline">
                      {isDone ? 'Hecho' : isActive ? 'En curso' : 'Pendiente'}
                    </span>
                  </button>

                  {isActive && (
                    <div className="px-4 sm:px-5 pb-5 pl-[52px] sm:pl-[72px] space-y-4">
                      <p className="text-xs sm:text-sm text-[#b4b4b4] leading-relaxed">{step.intro}</p>

                      <ul className="space-y-2">
                        {step.tasks.map((task) => (
                          <li key={task} className="flex items-start gap-2 text-xs text-[#b4b4b4]">
                            <span className="w-4 h-4 rounded-full border border-[#3ecf8e]/40 text-[#3ecf8e] flex items-center justify-center shrink-0 mt-0.5">
                              <span className="w-1 h-1 rounded-full bg-[#3ecf8e]" />
                            </span>
                            <span>{task}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="flex items-start gap-2 rounded-xl border border-[#2e2e2e] bg-[#121212] p-3 text-[11px] text-[#898989]">
                        <svg className="w-4 h-4 text-[#3ecf8e] shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                        <span>{step.tip}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleStep(index)}
                          aria-pressed={isDone}
                          className={`od-press od-focus px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                            isDone
                              ? 'bg-[#242424] text-[#b4b4b4] border border-[#393939]'
                              : 'bg-[#3ecf8e] text-[#121212] hover:bg-[#3ecf8e]/90'
                          }`}
                        >
                          {isDone ? 'Desmarcar paso' : 'Marcar como hecho'}
                        </button>

                        {!part && (
                          <button
                            type="button"
                            onClick={() => {
                              soundEffects.playClick();
                              onNavigate('builder');
                            }}
                            className="od-press od-focus px-4 py-2 rounded-xl text-xs font-medium bg-[#181818] border border-[#2e2e2e] hover:border-[#3ecf8e]/50 text-[#b4b4b4] hover:text-[#fafafa] cursor-pointer"
                          >
                            Elegir {CATEGORY_INFO[step.category].shortName}
                          </button>
                        )}

                        {index < GUIDE_STEPS.length - 1 && (
                          <button
                            type="button"
                            onClick={() => scrollToStep(index + 1)}
                            className="od-focus text-xs text-[#3ecf8e] hover:text-[#fafafa] cursor-pointer px-2 py-2"
                          >
                            Siguiente paso →
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#2e2e2e] bg-[#141414] p-4">
              <div className="text-xs text-[#898989]">
                {isComplete
                  ? '¡Listo! Ya tenés la PC armada. Encendé y revisá que todos los ventiladores giren.'
                  : 'Tip: hacé los pasos en orden. Cada uno prepara el siguiente.'}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetProgress}
                  className="od-focus px-3 py-2 rounded-xl text-xs text-[#898989] hover:text-[#fafafa] bg-[#181818] border border-[#2e2e2e] cursor-pointer"
                >
                  Reiniciar guía
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    onNavigate('builder');
                  }}
                  className="od-press od-focus px-4 py-2 rounded-xl text-xs font-semibold bg-[#3ecf8e] text-[#121212] hover:bg-[#3ecf8e]/90 cursor-pointer"
                >
                  Ir a mi ensamble
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
