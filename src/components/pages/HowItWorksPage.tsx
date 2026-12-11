import React, { useState } from 'react';
import { ActivePage } from '../../types/pcBuilder';
import { soundEffects } from '../../utils/soundEffects';

interface HowItWorksPageProps {
  onNavigate: (page: ActivePage) => void;
}

export const HowItWorksPage: React.FC<HowItWorksPageProps> = ({ onNavigate }) => {
  const [activeStep, setActiveStep] = useState<number>(1);

  const steps = [
    {
      num: 1,
      badge: 'Paso 1: Selección Guiada',
      title: 'Elige tus componentes pieza por pieza',
      desc: 'Nuestra interfaz categoriza los 8 componentes clave (Chasis, Tarjeta Madre, Procesador, Cooler, RAM, GPU, Almacenamiento y Fuente). No requieres conocimientos avanzados: el sistema te sugiere qué componente elegir primero y te muestra especificaciones en lenguaje claro y comprensible.',
      highlight: 'Filtro inteligente activo: las piezas incompatibles se ocultan o se señalan con advertencia visual.',
      tip: 'Recomendación: Empieza siempre por la Tarjeta Madre o el Procesador para definir la plataforma (Intel o AMD).',
    },
    {
      num: 2,
      badge: 'Paso 2: Composición Visual en Capas',
      title: 'Visualiza el ensamble en tiempo real',
      desc: 'A medida que haces clic en un componente, este se superpone magnéticamente en su capa y posición física exacta dentro del escenario con animaciones de entrada suaves y auto-escalado perfecto para móvil y escritorio.',
      highlight: 'Composición en capas independiente: Cada pieza tiene su propio plano de profundidad (Z-index) y proporciones calibradas.',
      tip: 'Puedes activar el modo de inspección (?bodegon-debug) para verificar los límites y posiciones relativas de cada componente.',
    },
    {
      num: 3,
      badge: 'Paso 3: Validación Ángel de la Guarda',
      title: 'Verificación automática de compatibilidad',
      desc: 'El motor "Ángel de la Guarda" audita continuamente cada variable crítica: compatibilidad de sockets (ej. LGA 1700 vs AM5), tipo de memoria RAM (DDR4 vs DDR5), factor de forma físico (ATX vs Micro-ATX) y cálculo de vatios totales consumidos frente a la capacidad de la fuente de poder elegida.',
      highlight: 'Si una tarjeta gráfica requiere más energía que la fuente seleccionada, la app te sugiere de inmediato la potencia adecuada.',
      tip: 'Si el semáforo está en verde, tienes 100% de certeza de que tu ensamble funcionará en el mundo real.',
    },
    {
      num: 4,
      badge: 'Paso 4: Cotización y Asesoría Técnica',
      title: 'Obtén tu presupuesto y enciende tu equipo virtual',
      desc: 'Revisa el resumen con el precio desglosado de cada pieza. Puedes encender la PC virtualmente para comprobar la rotación de ventiladores y personalizar la iluminación RGB. Finalmente, exporta la cotización o presiona un botón para recibir asesoría personalizada por WhatsApp con técnicos de hardware certificados.',
      highlight: 'Acceso directo a cotizaciones descargables y asesoría técnica personalizada gratuita.',
      tip: 'Puedes compartir el enlace directo con un amigo o comunidad para recibir opiniones de tu ensamble.',
    },
  ];

  return (
    <div className="w-full py-12 md:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* SECCIÓN DE ENCABEZADO */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <span className="text-xs font-mono uppercase tracking-wider text-[#3ecf8e]">
            Guía de la Experiencia
          </span>
          <h1 className="text-3xl sm:text-5xl font-normal text-[#fafafa] tracking-tight">
            Armar una PC ahora es tan intuitivo como un videojuego
          </h1>
          <p className="text-sm sm:text-base text-[#b4b4b4] leading-relaxed">
            Eliminamos el laberinto de términos técnicos. Descubre el paso a paso diseñado para que cualquier persona, sin importar su experiencia previa, ensamble su computadora soñada con total seguridad.
          </p>
        </div>

        {/* STEP NAVIGATOR TABS */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-12">
          {steps.map((s) => (
            <button
              key={s.num}
              onClick={() => {
                setActiveStep(s.num);
                soundEffects.playClick();
              }}
              className={`px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer ${
                activeStep === s.num
                  ? 'bg-[#3ecf8e] text-[#121212]'
                  : 'bg-[#181818] border border-[#2e2e2e] text-[#b4b4b4] hover:text-[#fafafa] hover:border-[#393939]'
              }`}
            >
              Paso {s.num}: {s.title.split(' ')[0]} {s.title.split(' ')[1]}
            </button>
          ))}
        </div>

        {/* ACTIVE STEP SPOTLIGHT CARD */}
        {(() => {
          const current = steps.find((s) => s.num === activeStep) || steps[0];
          return (
            <div className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-8 md:p-12 mb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#242424] border border-[#2e2e2e] text-xs text-[#3ecf8e]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3ecf8e]" />
                    <span>{current.badge}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-medium text-[#fafafa] tracking-tight">
                    {current.title}
                  </h2>
                  <p className="text-sm sm:text-base text-[#b4b4b4] leading-relaxed">
                    {current.desc}
                  </p>
                  <div className="p-4 rounded-xl bg-[#181818] border border-[#2e2e2e] text-xs text-[#fafafa] flex items-start gap-3">
                    <svg className="w-4 h-4 text-[#3ecf8e] shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <polygon strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    <div>
                      <span className="font-medium text-[#fafafa]">Característica clave: </span>
                      <span className="text-[#b4b4b4]">{current.highlight}</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#121212] border border-[#2e2e2e] text-xs text-[#898989] flex items-center gap-2">
                    <svg className="w-4 h-4 text-[#3ecf8e] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    <span>{current.tip}</span>
                  </div>
                </div>

                {/* Visual Representation Graphic */}
                <div className="lg:col-span-5 bg-[#181818] border border-[#2e2e2e] rounded-2xl p-6 flex flex-col items-center justify-center min-h-[300px] text-center">
                  <div className="w-16 h-16 rounded-2xl bg-[#242424] border border-[#393939] flex items-center justify-center text-[#3ecf8e] text-2xl font-mono mb-4">
                    0{current.num}
                  </div>
                  <h3 className="text-sm font-medium text-[#fafafa] mb-2">Simulación de {current.title}</h3>
                  <p className="text-xs text-[#898989] max-w-xs mb-6">
                    Retroalimentación visual interactiva en tiempo real sobre el chasis 3D virtual.
                  </p>
                  <button
                    onClick={() => {
                      onNavigate('builder');
                      soundEffects.playClick();
                    }}
                    className="px-5 py-2.5 bg-[#3ecf8e] text-[#121212] hover:bg-[#3ecf8e]/90 text-xs font-medium rounded-full cursor-pointer transition-colors"
                  >
                    Probar en el Armador
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* 4 DETAILED PROCESS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-20">
          <div className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-6 space-y-3">
            <span className="text-xs font-mono text-[#3ecf8e]">01 / PIEZAS</span>
            <h4 className="text-lg font-medium text-[#fafafa]">Compatibilidad de Sockets Garantizada</h4>
            <p className="text-xs text-[#b4b4b4] leading-relaxed">
              El socket de la tarjeta madre y el del procesador deben coincidir al 100%. Si eliges una tarjeta Arktek H110M (socket LGA 1151), la app desactiva automáticamente procesadores incompatibles como los Ryzen AM5 o Intel LGA 1700.
            </p>
          </div>

          <div className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-6 space-y-3">
            <span className="text-xs font-mono text-[#3ecf8e]">02 / ENERGÍA</span>
            <h4 className="text-lg font-medium text-[#fafafa]">Cálculo Dinámico de Potencia (PSU)</h4>
            <p className="text-xs text-[#b4b4b4] leading-relaxed">
              La app suma en vivo los vatios de consumo (TDP) del procesador y la tarjeta gráfica más un margen de seguridad del 35% para asegurar que la fuente de poder soporte picos de carga en juegos pesados.
            </p>
          </div>

          <div className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-6 space-y-3">
            <span className="text-xs font-mono text-[#3ecf8e]">03 / DIMENSIONES</span>
            <h4 className="text-lg font-medium text-[#fafafa]">Gabinete y Espacio Físico</h4>
            <p className="text-xs text-[#b4b4b4] leading-relaxed">
              Un gabinete compacto Micro-ATX no admitirá una tarjeta madre ATX grande ni tarjetas gráficas de tres ventiladores de más de 320mm. La app comprueba las medidas físicas automáticamente.
            </p>
          </div>

          <div className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-6 space-y-3">
            <span className="text-xs font-mono text-[#3ecf8e]">04 / MEMORIA</span>
            <h4 className="text-lg font-medium text-[#fafafa]">Diferenciación DDR4 vs DDR5</h4>
            <p className="text-xs text-[#b4b4b4] leading-relaxed">
              Las memorias DDR4 y DDR5 no son intercambiables físicamente. La aplicación verifica que el estándar de RAM coincida milimétricamente con las ranuras de tu placa base.
            </p>
          </div>
        </div>

        {/* SECCIÓN DE CTA */}
        <div className="text-center bg-[#181818] border border-[#2e2e2e] rounded-2xl p-10 max-w-3xl mx-auto space-y-4">
          <h3 className="text-2xl sm:text-3xl font-normal text-[#fafafa]">
            Pon en práctica estos pasos ahora mismo
          </h3>
          <p className="text-xs sm:text-sm text-[#b4b4b4] max-w-lg mx-auto">
            Abre el Armador de PC interactivo, personaliza tu configuración con la Construcción en Espejo 3D y descubre el presupuesto estimado al instante.
          </p>
          <div className="pt-2">
            <button
              onClick={() => {
                onNavigate('builder');
                soundEffects.playClick();
              }}
              className="px-6 py-3 bg-[#3ecf8e] text-[#121212] hover:bg-[#3ecf8e]/90 font-medium text-xs rounded-full cursor-pointer transition-colors"
            >
              Iniciar Armador de PC
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
