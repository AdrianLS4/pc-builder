import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BottomSheetSnap,
  computeDraggedSheetHeight,
  computeSheetBorderRadius,
  getSnapHeightPx,
  resolveSheetSnapAction,
} from '../../utils/bottomSheetPhysics';

interface MobileBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  stepNumber?: number;
  isRequired?: boolean;
  accentWarning?: boolean;
  dialogId: string;
  children: (controls: {
    snap: BottomSheetSnap;
    expandToFull: () => void;
    collapseToHalf: () => void;
  }) => React.ReactNode;
}

const getViewportHeight = (): number => {
  if (typeof window === 'undefined') return 800;
  return Math.round(window.visualViewport?.height ?? window.innerHeight);
};

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  stepNumber,
  isRequired = true,
  accentWarning = false,
  dialogId,
  children,
}) => {
  const [rendered, setRendered] = useState(isOpen);
  const [entered, setEntered] = useState(false);
  const [snap, setSnap] = useState<BottomSheetSnap>('half');
  const [viewportHeight, setViewportHeight] = useState<number>(getViewportHeight);
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    pointerId: number;
    startY: number;
    startHeight: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
  } | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const listTouchStartYRef = useRef<number | null>(null);

  // Sync viewport height on resize / mobile browser bar collapse
  useEffect(() => {
    if (!rendered || typeof window === 'undefined') return;
    const handleResize = () => setViewportHeight(getViewportHeight());
    window.addEventListener('resize', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
    };
  }, [rendered]);

  // Open / close lifecycle with smooth slide animation
  useEffect(() => {
    if (isOpen) {
      setViewportHeight(getViewportHeight());
      setSnap('half');
      setDragHeight(null);
      setIsDragging(false);
      setRendered(true);
      const raf1 = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setEntered(true));
      });
      return () => window.cancelAnimationFrame(raf1);
    }

    setEntered(false);
    const timer = window.setTimeout(() => {
      setRendered(false);
      setDragHeight(null);
      setIsDragging(false);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  // Lock page scroll while sheet is mounted
  useEffect(() => {
    if (!rendered || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [rendered]);

  // Escape key to dismiss
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const expandToFull = useCallback(() => {
    setIsDragging(false);
    setDragHeight(null);
    setSnap('full');
  }, []);

  const collapseToHalf = useCallback(() => {
    setIsDragging(false);
    setDragHeight(null);
    setSnap('half');
  }, []);

  const currentHeight =
    dragHeight !== null ? dragHeight : getSnapHeightPx(snap, viewportHeight);
  const borderRadiusPx = computeSheetBorderRadius(currentHeight, viewportHeight);

  const handleDragPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    // Ignore taps on the explicit expand/close action buttons inside the header
    if ((event.target as HTMLElement).closest('[data-sheet-action-btn="true"]')) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    const startHeight = getSnapHeightPx(snap, viewportHeight);
    dragStateRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight,
      lastY: event.clientY,
      lastTime: performance.now(),
      velocityY: 0,
    };
    setIsDragging(true);
    setDragHeight(startHeight);
  };

  const handleDragPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    const dySinceLast = event.clientY - drag.lastY;
    drag.velocityY = dySinceLast / dt;
    drag.lastY = event.clientY;
    drag.lastTime = now;

    const deltaY = event.clientY - drag.startY;
    const nextHeight = computeDraggedSheetHeight({
      startHeight: drag.startHeight,
      deltaY,
      viewportHeight,
    });
    setDragHeight(nextHeight);
  };

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const deltaY = event.clientY - drag.startY;
    const finalHeight = computeDraggedSheetHeight({
      startHeight: drag.startHeight,
      deltaY,
      viewportHeight,
    });

    const action = resolveSheetSnapAction({
      currentSnap: snap,
      currentHeight: finalHeight,
      viewportHeight,
      deltaY,
      velocityY: drag.velocityY,
    });

    dragStateRef.current = null;
    setIsDragging(false);
    setDragHeight(null);

    if (action === 'close') {
      onClose();
    } else {
      setSnap(action);
    }
  };

  // Expand smoothly to full screen when user scrolls/swipes upward inside the options list
  const handleListTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    listTouchStartYRef.current = event.touches[0]?.clientY ?? null;
  };

  const handleListTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    const startY = listTouchStartYRef.current;
    const currentY = event.touches[0]?.clientY;
    if (startY === null || currentY === undefined) return;

    const deltaY = currentY - startY;
    const scrollTop = scrollContainerRef.current?.scrollTop ?? 0;

    if (snap === 'half' && deltaY < -22) {
      expandToFull();
      listTouchStartYRef.current = null;
    } else if (snap === 'full' && scrollTop <= 0 && deltaY > 45) {
      collapseToHalf();
      listTouchStartYRef.current = null;
    }
  };

  const handleListTouchEnd = () => {
    listTouchStartYRef.current = null;
  };

  const handleListScroll = () => {
    if (snap === 'half' && (scrollContainerRef.current?.scrollTop ?? 0) > 10) {
      expandToFull();
    }
  };

  if (!rendered || typeof document === 'undefined') return null;

  const sheetBorderClass = accentWarning
    ? 'border-amber-300/30'
    : 'border-lime-300/20';

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      id={dialogId}
      data-sheet-snap={snap}
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 bg-black/70 backdrop-blur-[3px] transition-opacity duration-300 ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Draggable / Expandable Bottom Sheet */}
      <div
        style={{
          height: `${currentHeight}px`,
          borderTopLeftRadius: `${borderRadiusPx}px`,
          borderTopRightRadius: `${borderRadiusPx}px`,
          transform: entered ? 'translate3d(0, 0, 0)' : 'translate3d(0, 100%, 0)',
        }}
        className={`relative z-10 flex w-full max-w-full flex-col overflow-hidden border-t ${sheetBorderClass} bg-[#1b1b1b] shadow-[0_-24px_70px_rgba(0,0,0,0.85)] will-change-[height,transform] ${
          isDragging
            ? 'transition-none'
            : 'transition-[height,transform,border-radius] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
      >
        {/* Drag Handle + Sheet Header */}
        <div
          onPointerDown={handleDragPointerDown}
          onPointerMove={handleDragPointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          data-testid="bottom-sheet-drag-handle"
          className="shrink-0 touch-none select-none border-b border-white/[0.08] bg-[#202020] px-4 pb-3 pt-2.5"
        >
          {/* Drag Handle Grip */}
          <div className="mb-2.5 flex cursor-grab justify-center active:cursor-grabbing">
            <span
              aria-hidden="true"
              className="h-1.5 w-12 rounded-full bg-white/30 transition-colors"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {typeof stepNumber === 'number' && (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-lime-300/25 bg-lime-300/10 font-mono text-[10px] font-semibold text-lime-200">
                  {stepNumber}
                </span>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate text-[13px] font-semibold tracking-tight text-white">
                    {title}
                  </h2>
                  {isRequired ? (
                    <span
                      aria-label="Obligatorio"
                      className="shrink-0 font-mono text-[11px] font-bold leading-none text-lime-300"
                    >
                      *
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-[#9aa79a]">
                      Opcional
                    </span>
                  )}
                </div>
                {subtitle && (
                  <p className="mt-0.5 truncate font-mono text-[10px] text-[#849185]">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                data-sheet-action-btn="true"
                onClick={() => (snap === 'half' ? expandToFull() : collapseToHalf())}
                aria-label={
                  snap === 'half'
                    ? 'Ampliar a pantalla completa'
                    : 'Volver a media pantalla'
                }
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#b4c0b4] transition-colors hover:border-lime-300/30 hover:text-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300/60"
              >
                {snap === 'half' ? (
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 15l7-7 7 7" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                )}
              </button>

              <button
                type="button"
                data-sheet-action-btn="true"
                onClick={onClose}
                aria-label={`Cerrar ${title}`}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-[#b4c0b4] transition-colors hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300/60"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Sheet Content */}
        <div
          ref={scrollContainerRef}
          onTouchStart={handleListTouchStart}
          onTouchMove={handleListTouchMove}
          onTouchEnd={handleListTouchEnd}
          onScroll={handleListScroll}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
          {children({ snap, expandToFull, collapseToHalf })}
        </div>
      </div>
    </div>,
    document.body,
  );
};
