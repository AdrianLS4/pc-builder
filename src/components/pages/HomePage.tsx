import React from 'react';
import { ActivePage, BuildConfiguration } from '../../types/pcBuilder';
import { StillLifeViewer } from '../bodegon/StillLifeViewer';
import { soundEffects } from '../../utils/soundEffects';

interface HomePageProps {
  onNavigate: (page: ActivePage) => void;
  build: BuildConfiguration;
  onLoadPreset: (presetId: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, build, onLoadPreset }) => {
  return (
    <div className="w-full">
      {/* 1. SECCIÓN PRINCIPAL DESTACADA (HERO) */}
      <section className="relative pt-12 pb-20 md:pt-20 md:pb-28 overflow-hidden">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          {/* Announcement Pill */}
          <div className="flex justify-center mb-6">
            <button
              onClick={() => {
                onNavigate('how-it-works');
                soundEffects.playClick();
              }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#242424] border border-[#2e2e2e] hover:border-[#393939] text-xs text-[#b4b4b4] hover:text-[#fafafa] transition-all cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-[#3ecf8e]" />
              <span className="text-[#fafafa] font-medium">Construcción en Espejo 3D</span>
              <span className="text-[#898989]">•</span>
              <span>Adiós a los errores de compatibilidad</span>
              <svg className="w-3.5 h-3.5 text-[#898989]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Centered Display Headline (Supabase Style) */}
          <div className="text-center max-w-4xl mx-auto space-y-4">
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-normal text-[#fafafa] tracking-tight leading-[1.05]">
              Arma tu computadora ideal.
              <br />
              <span className="text-[#3ecf8e]">Sin miedo a la incompatibilidad.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#b4b4b4] max-w-2xl mx-auto font-normal leading-relaxed pt-2">
              Transformamos la complejidad técnica de sockets, vatios y frecuencias en una experiencia visual 3D interactiva tipo videojuego donde cada componente se ensambla magnéticamente ante tus ojos.
            </p>

            {/* Dos caminos, una acción principal */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-6">
              <button
                onClick={() => {
                  onNavigate('builder');
                  soundEffects.playClick();
                }}
                className="od-press od-focus px-7 py-3.5 bg-[#3ecf8e] hover:bg-[#3ecf8e]/90 border border-[#3ecf8e] text-[#121212] font-semibold text-sm rounded-full transition-all cursor-pointer shadow-lg shadow-[#3ecf8e]/20 flex items-center gap-2"
              >
                <span>Armar mi PC ahora</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </button>
              <button
                onClick={() => {
                  onNavigate('guide');
                  soundEffects.playClick();
                }}
                className="od-press od-focus px-6 py-3.5 bg-[#181818] hover:bg-[#222] text-[#fafafa] font-medium text-sm rounded-full border border-[#393939] hover:border-[#3ecf8e]/60 transition-all cursor-pointer flex items-center gap-2"
              >
                <svg className="w-4 h-4 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253z" />
                </svg>
                Ver guía de ensamble
              </button>
            </div>

            {/* Ruta clara: elegir, verificar, ensamblar */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-2 max-w-3xl mx-auto text-left">
              {[
                {
                  num: '01',
                  title: 'Elegí tus 8 piezas',
                  desc: 'El armador te guía categoría por categoría.',
                  page: 'builder' as const,
                },
                {
                  num: '02',
                  title: 'Verificá compatibilidad',
                  desc: 'El Ángel de la Guarda revisa todo en vivo.',
                  page: 'builder' as const,
                },
                {
                  num: '03',
                  title: 'Seguí la guía',
                  desc: 'Ocho pasos para ensamblar sin dudas.',
                  page: 'guide' as const,
                },
              ].map((step) => (
                <button
                  key={step.num}
                  onClick={() => {
                    onNavigate(step.page);
                    soundEffects.playClick();
                  }}
                  className="od-press od-focus group rounded-xl border border-[#2e2e2e] bg-[#161616] hover:border-[#3ecf8e]/50 hover:bg-[#1a1a1a] p-3.5 text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#3ecf8e]">{step.num}</span>
                    <svg className="w-3.5 h-3.5 text-[#4d4d4d] group-hover:text-[#3ecf8e] transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                  <span className="block text-xs font-medium text-[#fafafa] mt-1.5">{step.title}</span>
                  <span className="block text-[11px] text-[#898989] mt-0.5 leading-snug">{step.desc}</span>
                </button>
              ))}
            </div>

            <p className="pt-3 text-[11px] text-[#898989]">
              ¿No sabés qué piezas elegir?{' '}
              <button
                onClick={() => {
                  onNavigate('wizard');
                  soundEffects.playClick();
                }}
                className="od-focus text-[#3ecf8e] hover:text-[#fafafa] underline underline-offset-2 cursor-pointer"
              >
                Usá el asistente de 6 pasos
              </button>
            </p>
          </div>

          {/* Hero Bodegón Interactive Showcase */}
          <div className="mt-14 relative max-w-4xl mx-auto">
            <div className="relative rounded-2xl p-1 bg-gradient-to-b from-[#2e2e2e] to-transparent">
              <StillLifeViewer build={build} />
            </div>

            {/* Floating Quick Preset Chips */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-[#898989]">Probar ensamble rápido:</span>
              <button
                onClick={() => onLoadPreset('preset-gaming-sweetspot')}
                className="px-3 py-1 rounded-full bg-[#181818] border border-[#2e2e2e] hover:border-[#3ecf8e] text-[#b4b4b4] hover:text-[#3ecf8e] transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <svg className="w-3 h-3 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span>Gamer Pro RTX 4070</span>
              </button>
              <button
                onClick={() => onLoadPreset('preset-esports-budget')}
                className="px-3 py-1 rounded-full bg-[#181818] border border-[#2e2e2e] hover:border-[#3ecf8e] text-[#b4b4b4] hover:text-[#3ecf8e] transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <svg className="w-3 h-3 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 6v12a3 3 0 103-3H6a3 3 0 103 3V6a3 3 0 10-3 3h12a3 3 0 10-3-3" />
                </svg>
                <span>Esports Starter Intel</span>
              </button>
              <button
                onClick={() => onLoadPreset('preset-budget-office')}
                className="px-3 py-1 rounded-full bg-[#181818] border border-[#2e2e2e] hover:border-[#3ecf8e] text-[#b4b4b4] hover:text-[#3ecf8e] transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <svg className="w-3 h-3 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
                <span>Arktek H110M Económico</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip / Brand Cloud */}
      <section className="py-12 border-y border-[#2e2e2e] bg-[#121212]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <p className="text-center text-xs text-[#898989] uppercase tracking-wider mb-8">
            Componentes y especificaciones técnicas verificadas de los principales fabricantes
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14 opacity-70">
            {['INTEL', 'AMD RYZEN', 'NVIDIA GEFORCE', 'ASUS ROG', 'CORSAIR', 'MSI', 'SEASONIC', 'KINGSTON'].map(
              (brand) => (
                <span key={brand} className="text-sm font-mono tracking-widest text-[#898989] font-medium hover:text-[#fafafa] transition-colors cursor-default">
                  {brand}
                </span>
              )
            )}
          </div>
        </div>
      </section>

      {/* 2. SECCIÓN CÓMO FUNCIONA (4 STEPS) */}
      <section className="py-20 md:py-28 max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-xs font-medium text-[#3ecf8e] uppercase tracking-wider mb-3">Flujo del Proceso</h2>
          <h3 className="text-3xl sm:text-4xl font-normal text-[#fafafa] tracking-tight">
            Armar tu computadora nunca fue tan simple
          </h3>
          <p className="text-sm text-[#b4b4b4] mt-3">
            Cuatro sencillos pasos que te llevan desde una idea hasta un presupuesto real y verificado en 3D.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            {
              num: '01',
              title: 'Elegir componentes',
              desc: 'Selecciona pieza por pieza con una interfaz intuitiva que filtra sólo lo compatible con tu selección.',
            },
            {
              num: '02',
              title: 'Construcción en Espejo',
              desc: 'Mira en tiempo real cómo cada componente vuela y encaja magnéticamente en su ranura correcta del chasis 3D.',
            },
            {
              num: '03',
              title: 'Auditoría Ángel de la Guarda',
              desc: 'El sistema calcula en vivo vatios de PSU, sockets LGA/AM5, RAM DDR4/DDR5 y dimensiones de GPU.',
            },
            {
              num: '04',
              title: 'Cotización y Asesoría',
              desc: 'Obtén el precio total desglosado, enciende la PC virtual con luces RGB y solicita asesoría técnica.',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-6 relative group hover:border-[#393939] transition-colors"
            >
              <span className="font-mono text-2xl text-[#3ecf8e] mb-4 block">{step.num}</span>
              <h4 className="text-base font-medium text-[#fafafa] mb-2">{step.title}</h4>
              <p className="text-xs text-[#b4b4b4] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. SECCIÓN DE LISTA DE CARACTERÍSTICAS */}
      <section className="py-20 border-t border-[#2e2e2e] bg-[#121212]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-medium text-[#3ecf8e] uppercase tracking-wider mb-3">Diseñado para la Tranquilidad</h2>
            <h3 className="text-3xl sm:text-4xl font-normal text-[#fafafa] tracking-tight">
              Tecnología que elimina las dudas técnicas
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-8 hover:border-[#393939] transition-colors">
              <div className="w-10 h-10 rounded-full bg-[#181818] border border-[#2e2e2e] flex items-center justify-center text-[#3ecf8e] mb-6">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h4 className="text-lg font-medium text-[#fafafa] mb-2">Filtro "Ángel de la Guarda"</h4>
              <p className="text-sm text-[#b4b4b4] leading-relaxed mb-4">
                Si eliges una tarjeta madre LGA 1151 (como la Arktek H110M), la app bloquea automáticamente procesadores incompatibles y te alerta si la fuente no alcanza para tu tarjeta de video.
              </p>
              <div className="flex items-center gap-3 text-xs text-[#3ecf8e]">
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Cero compras erróneas</span>
                </span>
                <span className="text-[#4d4d4d]">•</span>
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Cálculos de TDP reales</span>
                </span>
              </div>
            </div>

            <div className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-8 hover:border-[#393939] transition-colors">
              <div className="w-10 h-10 rounded-full bg-[#181818] border border-[#2e2e2e] flex items-center justify-center text-[#3ecf8e] mb-6">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" />
                </svg>
              </div>
              <h4 className="text-lg font-medium text-[#fafafa] mb-2">Construcción en Capas en Tiempo Real</h4>
              <p className="text-sm text-[#b4b4b4] leading-relaxed mb-4">
                No imagines cómo se verá tu computadora. El escenario virtual superpone cada pieza con precisión geométrica y proporciones auto-escalables.
              </p>
              <div className="flex items-center gap-3 text-xs text-[#3ecf8e]">
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Vista de ensamble completo</span>
                </span>
                <span className="text-[#4d4d4d]">•</span>
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Escalado responsivo móvil y desktop</span>
                </span>
              </div>
            </div>

            <div className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-8 hover:border-[#393939] transition-colors">
              <div className="w-10 h-10 rounded-full bg-[#181818] border border-[#2e2e2e] flex items-center justify-center text-[#3ecf8e] mb-6">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h4 className="text-lg font-medium text-[#fafafa] mb-2">Auditoría Instantánea de Compatibilidad</h4>
              <p className="text-sm text-[#b4b4b4] leading-relaxed mb-4">
                El motor verifica automáticamente sockets de CPU, ranuras DDR4/DDR5 y holgura física para garantizar que todo encaje a la perfección.
              </p>
              <div className="flex items-center gap-3 text-xs text-[#3ecf8e]">
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Validación de sockets y ranuras</span>
                </span>
                <span className="text-[#4d4d4d]">•</span>
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Protección contra sobrecargas</span>
                </span>
              </div>
            </div>

            <div className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-8 hover:border-[#393939] transition-colors">
              <div className="w-10 h-10 rounded-full bg-[#181818] border border-[#2e2e2e] flex items-center justify-center text-[#3ecf8e] mb-6">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h4 className="text-lg font-medium text-[#fafafa] mb-2">Cotización Transparente y Asesoría</h4>
              <p className="text-sm text-[#b4b4b4] leading-relaxed mb-4">
                Desglose claro de precios pieza por pieza, estimación de envío y botón directo para solicitar asesoría técnica personalizada por WhatsApp o correo antes de comprar.
              </p>
              <div className="flex items-center gap-3 text-xs text-[#3ecf8e]">
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Precios en USD / Moneda Local</span>
                </span>
                <span className="text-[#4d4d4d]">•</span>
                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Exportación de presupuesto</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. SECCIÓN DE TESTIMONIOS (MASONRY GRID) */}
      <section className="py-20 md:py-28 max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-xs font-medium text-[#3ecf8e] uppercase tracking-wider mb-3">Testimonios Reales</h2>
          <h3 className="text-3xl sm:text-4xl font-normal text-[#fafafa] tracking-tight">
            Lo que dicen quienes ya armaron su equipo
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              quote: 'Siempre me daba pánico comprar piezas que no encajaran o una fuente que se quedara corta. El Ángel de la Guarda me avisó que necesitaba 750W para la RTX 4070 y el ensamble 3D me dio la seguridad total.',
              name: 'Diego R.',
              role: 'Gamer competitivo',
              avatar: 'DR',
            },
            {
              quote: 'Poder ver la tarjeta madre con el socket exacto y cómo se inserta la memoria RAM en 3D fue como un juego. Mi primera PC armada en casa sin tener que pagar a nadie por ensamblarla.',
              name: 'Camila S.',
              role: 'Diseñadora 3D & Streamer',
              avatar: 'CS',
            },
            {
              quote: 'Utilicé la cotización generada por la app para pedir asesoría técnica y me respondieron de inmediato confirmando que todas las piezas tenían garantía. El servicio es de 10.',
              name: 'Martín V.',
              role: 'Desarrollador de Software',
              avatar: 'MV',
            },
          ].map((t, idx) => (
            <div
              key={idx}
              className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-6 flex flex-col justify-between hover:border-[#393939] transition-colors"
            >
              <p className="text-xs sm:text-sm text-[#b4b4b4] leading-relaxed mb-6">"{t.quote}"</p>
              <div className="flex items-center gap-3 pt-4 border-t border-[#2e2e2e]">
                <div className="w-9 h-9 rounded-full bg-[#242424] border border-[#393939] flex items-center justify-center font-mono text-xs text-[#fafafa]">
                  {t.avatar}
                </div>
                <div>
                  <h5 className="text-sm font-medium text-[#fafafa]">{t.name}</h5>
                  <p className="text-xs text-[#898989]">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. SECCIÓN DE CTA FINAL */}
      <section className="py-20 border-t border-[#2e2e2e] bg-[#121212] text-center">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
          <h2 className="text-3xl sm:text-5xl font-normal text-[#fafafa] tracking-tight">
            ¿Listo para construir tu próxima máquina?
          </h2>
          <p className="text-sm sm:text-base text-[#b4b4b4] max-w-xl mx-auto">
            Entra al Armador de PC interactivo ahora mismo, experimenta la Construcción en Espejo 3D y descubre lo fácil que es cotizar tu ensamble.
          </p>
          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => {
                onNavigate('builder');
                soundEffects.playClick();
              }}
              className="od-press od-focus px-8 py-3.5 bg-[#3ecf8e] hover:border-[#1f4b37] border border-[#3ecf8e] text-[#121212] font-semibold text-sm rounded-full transition-all cursor-pointer hover:bg-[#3ecf8e]/90"
            >
              Empezar mi ensamble
            </button>
            <button
              onClick={() => {
                onNavigate('guide');
                soundEffects.playClick();
              }}
              className="od-press od-focus px-6 py-3.5 bg-[#181818] hover:bg-[#222] border border-[#393939] hover:border-[#3ecf8e]/60 text-[#fafafa] font-medium text-sm rounded-full transition-all cursor-pointer"
            >
              Ver la guía paso a paso
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
