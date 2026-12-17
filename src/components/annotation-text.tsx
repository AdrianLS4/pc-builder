import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

export type AnnotationType = 'underline' | 'circle' | 'box' | 'strike';

export interface AnnotationTextProps {
  children: React.ReactNode;
  type?: AnnotationType;
  color?: string;
  duration?: number;
  delay?: number;
  strokeWidth?: number;
  padding?: number;
  className?: string;
}

interface MeasuredSize {
  width: number;
  height: number;
}

function wobble(seed: number, amplitude: number): number {
  const raw = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const fraction = raw - Math.floor(raw);
  return Number(((fraction * 2 - 1) * amplitude).toFixed(2));
}

const TYPE_SEEDS: Record<AnnotationType, number> = {
  underline: 11,
  circle: 29,
  box: 47,
  strike: 71,
};

/** Generates a deterministic hand-drawn SVG path string for a measured box. */
export function buildAnnotationPath(
  type: AnnotationType,
  width: number,
  height: number,
  padding = 4,
): string {
  if (width <= 0 || height <= 0) return '';

  const w = Number(width.toFixed(1));
  const h = Number(height.toFixed(1));
  const seed = TYPE_SEEDS[type] + w * 0.37 + h * 0.61;

  if (type === 'underline') {
    const baseY = h + 2;
    const y0 = (baseY + wobble(seed + 1, 1.1)).toFixed(2);
    const cx1 = (w * 0.34).toFixed(2);
    const cy1 = (baseY - 2.1 + wobble(seed + 2, 0.9)).toFixed(2);
    const cx2 = (w * 0.68).toFixed(2);
    const cy2 = (baseY + 1.1 + wobble(seed + 3, 0.9)).toFixed(2);
    const xEnd = (w + 1.5).toFixed(2);
    const yEnd = (baseY - 0.5 + wobble(seed + 4, 1.0)).toFixed(2);
    return `M -1 ${y0} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${xEnd} ${yEnd}`;
  }

  if (type === 'strike') {
    const midY = h * 0.54;
    const y0 = (midY + wobble(seed + 1, 1.5)).toFixed(2);
    const cx1 = (w * 0.34).toFixed(2);
    const cy1 = (midY - 1.8 + wobble(seed + 2, 1.1)).toFixed(2);
    const cx2 = (w * 0.67).toFixed(2);
    const cy2 = (midY + 1.4 + wobble(seed + 3, 1.1)).toFixed(2);
    const xEnd = (w + 2).toFixed(2);
    const yEnd = (midY + wobble(seed + 4, 1.5)).toFixed(2);
    return `M -2 ${y0} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${xEnd} ${yEnd}`;
  }

  if (type === 'box') {
    const left = -padding;
    const right = w + padding;
    const top = -padding;
    const bottom = h + padding;
    const startX = (left + wobble(seed + 1, 1.1)).toFixed(2);
    const startY = (top + wobble(seed + 2, 1.1)).toFixed(2);
    const trX = (right + wobble(seed + 3, 1.1)).toFixed(2);
    const trY = (top + wobble(seed + 4, 1.1)).toFixed(2);
    const brX = (right + wobble(seed + 5, 1.1)).toFixed(2);
    const brY = (bottom + wobble(seed + 6, 1.1)).toFixed(2);
    const blX = (left + wobble(seed + 7, 1.1)).toFixed(2);
    const blY = (bottom + wobble(seed + 8, 1.1)).toFixed(2);
    const topMidX = (w * 0.5).toFixed(2);
    const topMidY = (top + wobble(seed + 9, 1.4)).toFixed(2);
    const rightMidX = (right + wobble(seed + 10, 1.4)).toFixed(2);
    const rightMidY = (h * 0.5).toFixed(2);
    const botMidX = (w * 0.5).toFixed(2);
    const botMidY = (bottom + wobble(seed + 11, 1.4)).toFixed(2);
    const leftMidX = (left + wobble(seed + 12, 1.4)).toFixed(2);
    const leftMidY = (h * 0.5).toFixed(2);
    const endX = (left + 1.5 + wobble(seed + 13, 0.9)).toFixed(2);
    const endY = (top - 1 + wobble(seed + 14, 0.9)).toFixed(2);

    return [
      `M ${startX} ${startY}`,
      `Q ${topMidX} ${topMidY}, ${trX} ${trY}`,
      `Q ${rightMidX} ${rightMidY}, ${brX} ${brY}`,
      `Q ${botMidX} ${botMidY}, ${blX} ${blY}`,
      `Q ${leftMidX} ${leftMidY}, ${endX} ${endY}`,
    ].join(' ');
  }

  // Hand-drawn elliptical loop with kappa Bezier handles and a subtle closing overshoot.
  const cx = w / 2;
  const cy = h / 2;
  const rx = w / 2 + padding + 4;
  const ry = h / 2 + padding + 1;
  const k = 0.5523;
  const ox = rx * k;
  const oy = ry * k;

  const pTopX = (cx + rx * 0.1 + wobble(seed + 1, 1.2)).toFixed(2);
  const pTopY = (cy - ry + wobble(seed + 2, 1.1)).toFixed(2);
  const pRightX = (cx + rx + wobble(seed + 3, 1.3)).toFixed(2);
  const pRightY = (cy + wobble(seed + 4, 1.2)).toFixed(2);
  const pBotX = (cx + wobble(seed + 5, 1.2)).toFixed(2);
  const pBotY = (cy + ry + wobble(seed + 6, 1.1)).toFixed(2);
  const pLeftX = (cx - rx + wobble(seed + 7, 1.3)).toFixed(2);
  const pLeftY = (cy + wobble(seed + 8, 1.2)).toFixed(2);
  const pEndX = (cx + rx * 0.24 + wobble(seed + 9, 1.1)).toFixed(2);
  const pEndY = (cy - ry + 1.6 + wobble(seed + 10, 1.1)).toFixed(2);

  return [
    `M ${pTopX} ${pTopY}`,
    `C ${(cx + ox).toFixed(2)} ${(cy - ry + wobble(seed + 11, 1)).toFixed(2)}, ${(cx + rx + wobble(seed + 12, 1)).toFixed(2)} ${(cy - oy).toFixed(2)}, ${pRightX} ${pRightY}`,
    `C ${(cx + rx + wobble(seed + 13, 1)).toFixed(2)} ${(cy + oy).toFixed(2)}, ${(cx + ox).toFixed(2)} ${(cy + ry + wobble(seed + 14, 1)).toFixed(2)}, ${pBotX} ${pBotY}`,
    `C ${(cx - ox).toFixed(2)} ${(cy + ry + wobble(seed + 15, 1)).toFixed(2)}, ${(cx - rx + wobble(seed + 16, 1)).toFixed(2)} ${(cy + oy).toFixed(2)}, ${pLeftX} ${pLeftY}`,
    `C ${(cx - rx + wobble(seed + 17, 1)).toFixed(2)} ${(cy - oy).toFixed(2)}, ${(cx - ox).toFixed(2)} ${(cy - ry + wobble(seed + 18, 1)).toFixed(2)}, ${pEndX} ${pEndY}`,
  ].join(' ');
}

export const AnnotationText: React.FC<AnnotationTextProps> = ({
  children,
  type = 'underline',
  color = 'currentColor',
  duration = 0.5,
  delay = 0,
  strokeWidth = 2,
  padding = 4,
  className,
}) => {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const [size, setSize] = useState<MeasuredSize>({ width: 0, height: 0 });
  const isInView = useInView(containerRef, { once: true, amount: 'some' });
  const shouldReduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const width = rect.width || el.offsetWidth;
      const height = rect.height || el.offsetHeight;
      setSize((prev) =>
        Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5
          ? prev
          : { width, height },
      );
    };

    measure();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [children]);

  const pathD = useMemo(
    () => buildAnnotationPath(type, size.width, size.height, padding),
    [type, size.width, size.height, padding],
  );

  const isDrawn = Boolean(shouldReduceMotion) || isInView;

  return (
    <span
      ref={containerRef}
      className={['relative inline-block', className].filter(Boolean).join(' ')}
    >
      <span className="relative z-10">{children}</span>
      {pathD && (
        <svg
          aria-hidden="true"
          width={size.width}
          height={size.height}
          viewBox={`0 0 ${size.width} ${size.height}`}
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          <motion.path
            d={pathD}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={shouldReduceMotion ? false : { pathLength: 0, opacity: 0 }}
            animate={
              isDrawn
                ? { pathLength: 1, opacity: 1 }
                : { pathLength: 0, opacity: 0 }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : {
                    pathLength: {
                      duration,
                      delay,
                      ease: [0.22, 1, 0.36, 1],
                    },
                    opacity: {
                      duration: 0.01,
                      delay,
                    },
                  }
            }
          />
        </svg>
      )}
    </span>
  );
};
