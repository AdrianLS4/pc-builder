import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLoadingOverlay } from '../../context/LoadingOverlayContext';

export const MundoIreLoader: React.FC = () => {
  const { state } = useLoadingOverlay();
  const reduceMotion = useReducedMotion();

  const clamped = Math.min(100, Math.max(0, state.progress));
  const displayPercent = Math.round(clamped);

  return (
    <AnimatePresence>
      {state.visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label={`${state.label || 'Cargando'} ${displayPercent}%`}
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#0b0d0a]/94 backdrop-blur-md px-6"
        >
          {/* Mundo IRE · Pantalla de carga (fiel a Figma: 432x432 escalado responsive) */}
          <div className="relative isolate w-[min(82vw,360px)] sm:w-[400px] md:w-[432px] aspect-square overflow-hidden rounded-3xl shadow-[0_28px_80px_rgba(0,0,0,0.75)]">
            {/* Capa 0: Imagen original · color y textura */}
            <img
              src="/assets/mundo_ire_logo.jpg"
              alt="Mundo IRE"
              className="absolute inset-0 z-0 h-full w-full object-cover select-none"
              draggable={false}
            />

            {/* Capa 1: Revelado de color de abajo hacia arriba (clip-path GPU sin reflow) */}
            <img
              src="/assets/mundo_ire_logo.jpg"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 z-10 h-full w-full object-cover grayscale brightness-[0.76] contrast-[1.06] select-none"
              style={{ clipPath: `inset(0 0 ${clamped}% 0)` }}
              draggable={false}
            />

            {/* Capa 2: Visor de porcentaje · 0% a 100% */}
            <div className="pointer-events-none absolute inset-x-0 bottom-[5%] z-20 flex justify-center">
              <span
                className="inline-block w-[150px] text-center font-sans text-[29px] font-semibold leading-[38px] tracking-[0.45px] text-white tabular-nums drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                {displayPercent}%
              </span>
            </div>
          </div>

          {state.label && (
            <p className="mt-5 text-xs font-medium tracking-wide text-[#c5d0c2]">
              {state.label}
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
