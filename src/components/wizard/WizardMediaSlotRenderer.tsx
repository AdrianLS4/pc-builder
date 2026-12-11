import React, { useEffect, useState } from 'react';
import { WizardMediaSlot } from './wizardTypes';

export interface WizardMediaSlotRendererProps {
  slot: WizardMediaSlot;
  className?: string;
  mediaClassName?: string;
  fallbackIcon?: React.ReactNode;
  fallbackLabel?: string;
}

/**
 * Renderizador resiliente para slots multimedia del Wizard (video animado WebM/MP4,
 * GIF/imagen estática o fallback visual limpio cuando el asset aún no existe en /public).
 */
export const WizardMediaSlotRenderer: React.FC<WizardMediaSlotRendererProps> = ({
  slot,
  className = '',
  mediaClassName,
  fallbackIcon,
  fallbackLabel,
}) => {
  const [useFallbackImage, setUseFallbackImage] = useState<boolean>(false);
  const [hasFailed, setHasFailed] = useState<boolean>(false);

  useEffect(() => {
    setUseFallbackImage(false);
    setHasFailed(false);
  }, [slot.src, slot.fallbackSrc, slot.kind]);

  const handlePrimaryError = () => {
    if (!useFallbackImage && slot.fallbackSrc) {
      setUseFallbackImage(true);
      return;
    }
    setHasFailed(true);
  };

  if (hasFailed) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        {fallbackIcon ? (
          fallbackIcon
        ) : fallbackLabel ? (
          <div className="flex flex-col items-center justify-center gap-1.5 px-3 py-2 text-center text-[#737373]">
            <svg
              className="w-5 h-5 text-[#3ecf8e]/60"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span className="text-[10px] font-mono tracking-wide uppercase">
              {fallbackLabel}
            </span>
          </div>
        ) : (
          <svg
            className="w-5 h-5 text-[#3ecf8e]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
            />
          </svg>
        )}
      </div>
    );
  }

  const resolvedMediaClass = mediaClassName ?? 'w-full h-full object-contain';

  if (slot.kind === 'animated-video' && !useFallbackImage) {
    return (
      <div className={className}>
        <video
          src={slot.src}
          autoPlay
          loop
          muted
          playsInline
          aria-label={slot.alt}
          onError={handlePrimaryError}
          className={resolvedMediaClass}
        />
      </div>
    );
  }

  const imgSrc = useFallbackImage && slot.fallbackSrc ? slot.fallbackSrc : slot.src;

  return (
    <div className={className}>
      <img
        src={imgSrc}
        alt={slot.alt}
        loading="lazy"
        onError={() => setHasFailed(true)}
        className={resolvedMediaClass}
      />
    </div>
  );
};
