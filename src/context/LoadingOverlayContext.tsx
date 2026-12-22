import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

export interface LoaderState {
  visible: boolean;
  progress: number;
  label: string;
}

export interface RunLoaderOptions {
  label?: string;
  minDurationMs?: number;
}

export interface TransitionLoaderOptions {
  label?: string;
  durationMs?: number;
  onReady?: () => void;
}

/**
 * Curva orgánica para tareas asíncronas mientras esperan respuesta:
 * sube con ritmo natural hasta ~88% y nunca llega a 100% antes de que termine la tarea real.
 */
export function computeAsymptoticProgress(elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  // 0 -> ~45% en 600ms, ~70% en 1400ms, ~85% en 3000ms, techo suave en 90%
  const raw = 90 * (1 - Math.exp(-elapsedMs / 1050));
  return Math.min(90, Math.max(0, raw));
}

/**
 * Curva S suave para transiciones de pantalla (0% -> 100% en durationMs).
 */
export function computeTransitionProgress(elapsedMs: number, durationMs: number): number {
  if (durationMs <= 0) return 100;
  const t = Math.min(1, Math.max(0, elapsedMs / durationMs));
  // Ease-in-out cubic para sensación natural sin saltos bruscos
  const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  return eased * 100;
}

interface LoadingOverlayContextValue {
  state: LoaderState;
  runWithLoader: <T>(task: () => Promise<T>, options?: RunLoaderOptions) => Promise<T>;
  playTransitionLoader: (options?: TransitionLoaderOptions) => Promise<void>;
}

const LoadingOverlayContext = createContext<LoadingOverlayContextValue | undefined>(undefined);

export const LoadingOverlayProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<LoaderState>({
    visible: false,
    progress: 0,
    label: '',
  });

  const rafRef = useRef<number | null>(null);
  const runIdRef = useRef(0);
  const pendingResolveRef = useRef<(() => void) | null>(null);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (pendingResolveRef.current) {
      const resolvePrev = pendingResolveRef.current;
      pendingResolveRef.current = null;
      resolvePrev();
    }
  }, []);

  const animateTo100AndClose = useCallback((runId: number, startProgress: number): Promise<void> => {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || runId !== runIdRef.current) {
        if (runId === runIdRef.current) {
          setState({ visible: false, progress: 0, label: '' });
        }
        resolve();
        return;
      }

      stopRaf();
      pendingResolveRef.current = resolve;
      const safeResolve = () => {
        if (pendingResolveRef.current === resolve) {
          pendingResolveRef.current = null;
        }
        resolve();
      };

      const finishStart = performance.now();
      const glideDuration = 340;

      const stepFinish = (now: number) => {
        if (runId !== runIdRef.current) {
          safeResolve();
          return;
        }
        const t = Math.min(1, (now - finishStart) / glideDuration);
        const eased = 1 - Math.pow(1 - t, 3);
        const nextVal = startProgress + (100 - startProgress) * eased;

        setState((prev) => ({ ...prev, progress: nextVal }));

        if (t < 1) {
          rafRef.current = window.requestAnimationFrame(stepFinish);
        } else {
          rafRef.current = null;
          window.setTimeout(() => {
            if (runId === runIdRef.current) {
              setState((prev) => ({ ...prev, visible: false }));
            }
            safeResolve();
          }, 220);
        }
      };

      rafRef.current = window.requestAnimationFrame(stepFinish);
    });
  }, [stopRaf]);

  const runWithLoader = useCallback(
    async <T,>(task: () => Promise<T>, options: RunLoaderOptions = {}): Promise<T> => {
      const { label = 'Procesando...', minDurationMs = 1150 } = options;
      const runId = ++runIdRef.current;
      stopRaf();

      const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      let currentProgress = 0;

      setState({ visible: true, progress: 0, label });

      if (typeof window !== 'undefined') {
        const tick = (now: number) => {
          if (runId !== runIdRef.current) return;
          currentProgress = computeAsymptoticProgress(now - startedAt);
          setState((prev) => ({ ...prev, progress: currentProgress }));
          rafRef.current = window.requestAnimationFrame(tick);
        };
        rafRef.current = window.requestAnimationFrame(tick);
      }

      try {
        const result = await task();
        const elapsed =
          (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt;
        const remainingMin = Math.max(0, minDurationMs - elapsed);
        if (remainingMin > 0) {
          await new Promise((r) => window.setTimeout(r, remainingMin));
        }
        await animateTo100AndClose(runId, currentProgress);
        return result;
      } catch (err) {
        stopRaf();
        if (runId === runIdRef.current) {
          setState({ visible: false, progress: 0, label: '' });
        }
        throw err;
      }
    },
    [animateTo100AndClose],
  );

  const playTransitionLoader = useCallback(
    (options: TransitionLoaderOptions = {}): Promise<void> => {
      const { label = 'Cargando...', durationMs = 1250, onReady } = options;
      const runId = ++runIdRef.current;
      stopRaf();

      return new Promise((resolve) => {
        if (typeof window === 'undefined') {
          onReady?.();
          resolve();
          return;
        }

        const startedAt = performance.now();
        let midpointFired = false;
        setState({ visible: true, progress: 0, label });

        const tick = (now: number) => {
          if (runId !== runIdRef.current) {
            resolve();
            return;
          }
          const elapsed = now - startedAt;
          const nextVal = computeTransitionProgress(elapsed, durationMs);
          setState((prev) => ({ ...prev, progress: nextVal }));

          if (!midpointFired && nextVal >= 55) {
            midpointFired = true;
            onReady?.();
          }

          if (elapsed < durationMs) {
            rafRef.current = window.requestAnimationFrame(tick);
          } else {
            rafRef.current = null;
            if (!midpointFired) {
              midpointFired = true;
              onReady?.();
            }
            window.setTimeout(() => {
              if (runId === runIdRef.current) {
                setState((prev) => ({ ...prev, visible: false }));
              }
              resolve();
            }, 200);
          }
        };

        rafRef.current = window.requestAnimationFrame(tick);
      });
    },
    [],
  );

  const value = useMemo<LoadingOverlayContextValue>(
    () => ({ state, runWithLoader, playTransitionLoader }),
    [state, runWithLoader, playTransitionLoader],
  );

  return (
    <LoadingOverlayContext.Provider value={value}>
      {children}
    </LoadingOverlayContext.Provider>
  );
};

export function useLoadingOverlay(): LoadingOverlayContextValue {
  const ctx = useContext(LoadingOverlayContext);
  if (!ctx) {
    throw new Error('useLoadingOverlay debe usarse dentro de LoadingOverlayProvider');
  }
  return ctx;
}
