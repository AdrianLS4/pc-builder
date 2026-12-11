import React, { useEffect, useState } from 'react';
import type {
  BuildConfiguration,
  ComponentCategory,
  ComponentItem,
} from '../../types/pcBuilder';

/* ------------------------------------------------------------------ */
/*  CONFIGURACIÓN DE CAPAS                                             */
/*  Cada categoría tiene su propio <div> con su propia imagen PNG.     */
/*  Todo está en % del escenario (proporción 5:4), así que escala solo */
/*  en escritorio y en móvil. Ajusta left/top/width/height a tu gusto. */
/*  Tip: abre la página con ?bodegon-debug para ver todas las cajas.   */
/* ------------------------------------------------------------------ */

export interface StillLifeSlot {
  category: ComponentCategory;
  label: string;
  /** Posición y tamaño en % del escenario */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Orden de apilado: mayor = más al frente */
  z: number;
  /** El gabinete siempre se ve, aunque no haya elegido uno */
  alwaysVisible?: boolean;
}

export const STILL_LIFE_SLOTS: StillLifeSlot[] = [
  { category: 'case',        label: 'Gabinete',        left: 27, top: 4,  width: 46, height: 92, z: 10, alwaysVisible: true },
  { category: 'psu',         label: 'Fuente de poder', left: 4,  top: 24, width: 20, height: 28, z: 20 },
  { category: 'motherboard', label: 'Placa madre',     left: 34, top: 16, width: 32, height: 42, z: 20 },
  { category: 'cpu',         label: 'Procesador',      left: 44, top: 25, width: 10, height: 12, z: 30 },
  { category: 'cooler',      label: 'Enfriador',       left: 41, top: 21, width: 16, height: 20, z: 35 },
  { category: 'ram',         label: 'Memoria RAM',     left: 5,  top: 60, width: 22, height: 32, z: 40 },
  { category: 'storage',     label: 'Almacenamiento',  left: 74, top: 66, width: 21, height: 26, z: 40 },
  { category: 'gpu',         label: 'Tarjeta de video', left: 20, top: 54, width: 58, height: 26, z: 50 },
];

/* ------------------------------------------------------------------ */
/*  RESOLUCIÓN DE IMÁGENES                                             */
/*  1) component.stillImage (si agregas ese campo a tu catálogo)       */
/*  2) /bodegon/<categoria>.png (imagen por defecto de la categoría)   */
/*  3) /bodegon/<categoria>.svg (fallback vectorial limpio)            */
/* ------------------------------------------------------------------ */

type WithStillImage = ComponentItem & { stillImage?: string };

export const getStillImage = (component?: ComponentItem | null): string | undefined =>
  (component as WithStillImage | null | undefined)?.stillImage;

export const getStillSources = (
  category: ComponentCategory,
  component?: ComponentItem | null
): string[] => {
  const own = getStillImage(component);
  const fallbackPng = `/bodegon/${category}.png`;
  const fallbackSvg = `/bodegon/${category}.svg`;

  const sources: string[] = [];
  if (own) sources.push(own);
  if (!sources.includes(fallbackPng)) sources.push(fallbackPng);
  if (!sources.includes(fallbackSvg)) sources.push(fallbackSvg);

  return sources;
};

/* ------------------------------------------------------------------ */
/*  ESTILOS (animación de aparición y tamaño del escenario)            */
/* ------------------------------------------------------------------ */

const STYLES = `
.bodegon-stage {
  --bodegon-ease: cubic-bezier(.22, 1, .36, 1);
  position: relative;
  aspect-ratio: 5 / 4;
  /* móvil: el escenario se limita por altura para que quepa junto a la lista */
  height: min(34vh, calc((100vw - 2rem) * 0.8));
  max-width: 100%;
  margin-inline: auto;
}
@media (min-width: 1024px) {
  .bodegon-stage { height: auto; width: 100%; }
}
.bodegon-slot {
  position: absolute;
  opacity: 0;
  transform: translateY(14px) scale(0.96);
  transition: opacity 700ms var(--bodegon-ease), transform 700ms var(--bodegon-ease);
  pointer-events: none;
}
.bodegon-slot[data-shown="true"] {
  opacity: 1;
  transform: none;
}
.bodegon-img-in {
  animation: bodegon-img-in 600ms ease both;
}
@keyframes bodegon-img-in {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .bodegon-slot { transition: opacity 1ms linear; transform: none; }
  .bodegon-img-in { animation: none; }
}
`;

/* ------------------------------------------------------------------ */
/*  IMAGEN DE UNA CAPA                                                 */
/*  Prueba cada fuente en orden. Si ninguna existe (aún no subes tu    */
/*  PNG), muestra una caja punteada con el nombre del archivo esperado */
/* ------------------------------------------------------------------ */

const LayerImage: React.FC<{ sources: string[]; label: string }> = ({ sources, label }) => {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const src = sources[attempt];

  if (!src) {
    return (
      <div className="bodegon-img-in h-full w-full rounded-lg border border-dashed border-[#4d4d4d] bg-[#181818]/60 flex flex-col items-center justify-center text-center p-1 overflow-hidden shadow-inner">
        <span className="text-[11px] leading-tight text-[#fafafa] font-medium">{label}</span>
        <span className="text-[9px] leading-tight text-[#3ecf8e] font-mono break-all mt-0.5 opacity-80">
          {sources[0]}
        </span>
      </div>
    );
  }

  return (
    <img
      key={src}
      ref={(el) => {
        if (el && el.complete && el.naturalWidth > 0) setLoaded(true);
      }}
      src={src}
      alt={label}
      referrerPolicy="no-referrer"
      draggable={false}
      onLoad={() => setLoaded(true)}
      onError={() => {
        setLoaded(false);
        setAttempt((a) => a + 1);
      }}
      className={`h-full w-full object-contain select-none drop-shadow-md ${loaded ? 'bodegon-img-in' : 'opacity-0'}`}
    />
  );
};

/* ------------------------------------------------------------------ */
/*  UNA CAPA = UN DIV CON SU IMAGEN                                    */
/* ------------------------------------------------------------------ */

interface StillLayerProps {
  slot: StillLifeSlot;
  component?: ComponentItem | null;
  debug: boolean;
}

const StillLayer: React.FC<StillLayerProps> = ({ slot, component, debug }) => {
  const isShown = Boolean(slot.alwaysVisible || component);
  const wanted = getStillSources(slot.category, component);
  const wantedKey = wanted.join('|');

  // Guardamos la última imagen para que el fade-out al quitar una pieza se vea completo.
  // También precarga la imagen por defecto, así aparece sin esperar la red.
  const [sources, setSources] = useState<string[]>(wanted);
  useEffect(() => {
    if (component || slot.alwaysVisible) setSources(wanted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantedKey, Boolean(component)]);

  return (
    <div
      className="bodegon-slot"
      data-shown={isShown || debug}
      data-category={slot.category}
      aria-hidden={!isShown}
      style={{
        left: `${slot.left}%`,
        top: `${slot.top}%`,
        width: `${slot.width}%`,
        height: `${slot.height}%`,
        zIndex: slot.z,
        outline: debug ? '1px dashed #3ecf8e' : undefined,
      }}
    >
      <LayerImage key={sources.join('|')} sources={sources} label={slot.label} />
      {debug && (
        <span className="absolute left-0 top-0 bg-[#121212]/90 px-1 py-0.5 rounded text-[9px] font-mono leading-tight text-[#3ecf8e] border border-[#3ecf8e]/30 pointer-events-none">
          {slot.label} ({slot.left}%, {slot.top}%)
        </span>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  ESCENARIO                                                          */
/* ------------------------------------------------------------------ */

export interface StillLifeViewerProps {
  build: BuildConfiguration;
  /** Dibuja el contorno de todas las capas para ajustar posiciones */
  debug?: boolean;
  className?: string;
}

export const StillLifeViewer: React.FC<StillLifeViewerProps> = ({
  build,
  debug: explicitDebug,
  className = '',
}) => {
  // Check for ?bodegon-debug in URL or explicit prop
  const [debugMode, setDebugMode] = useState<boolean>(Boolean(explicitDebug));

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.has('bodegon-debug')) {
        setDebugMode(true);
      }
    }
  }, []);

  const installedNames = STILL_LIFE_SLOTS.filter(
    (s) => s.category !== 'case' && build[s.category]
  ).map((s) => build[s.category]!.name);

  const ariaLabel = installedNames.length
    ? `Gabinete con ${installedNames.join(', ')}`
    : 'Gabinete vacío';

  return (
    <>
      <style>{STYLES}</style>
      <div
        className={`rounded-2xl border border-[#2e2e2e] bg-[#0d0d0d] overflow-hidden relative ${className}`}
      >
        {/* Subtle grid pattern background */}
        <div
          className="absolute inset-0 opacity-[0.03] pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(#fafafa 1px, transparent 1px)`,
            backgroundSize: '16px 16px',
          }}
        />

        <div className="bodegon-stage" role="img" aria-label={ariaLabel}>
          {STILL_LIFE_SLOTS.map((slot) => (
            <StillLayer
              key={slot.category}
              slot={slot}
              component={build[slot.category]}
              debug={debugMode}
            />
          ))}
        </div>

        {/* Debug indicator pill at bottom right */}
        {debugMode && (
          <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-[#121212]/90 border border-[#3ecf8e] text-[10px] text-[#3ecf8e] font-mono rounded-full pointer-events-none">
            Modo Debug Activo (?bodegon-debug)
          </div>
        )}
      </div>
    </>
  );
};
