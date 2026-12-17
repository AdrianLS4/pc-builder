import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';
import {
  NOTIFICATION_ROLE_META,
  NotificationVariant,
  useNotifications,
} from '../../context/NotificationContext';

const VARIANT_STYLES: Record<
  NotificationVariant,
  {
    accentBar: string;
    iconWrap: string;
    border: string;
    progress: string;
    icon: React.ReactNode;
  }
> = {
  success: {
    accentBar: 'bg-[#c5e964]',
    iconWrap: 'border-lime-300/30 bg-lime-300/10 text-lime-300',
    border: 'border-lime-300/25',
    progress: 'bg-[#c5e964]/70',
    icon: <CheckCircle2 size={16} />,
  },
  error: {
    accentBar: 'bg-red-400',
    iconWrap: 'border-red-400/30 bg-red-400/10 text-red-300',
    border: 'border-red-400/30',
    progress: 'bg-red-400/75',
    icon: <AlertCircle size={16} />,
  },
  warning: {
    accentBar: 'bg-amber-300',
    iconWrap: 'border-amber-300/30 bg-amber-300/10 text-amber-200',
    border: 'border-amber-300/25',
    progress: 'bg-amber-300/75',
    icon: <AlertTriangle size={16} />,
  },
  info: {
    accentBar: 'bg-sky-300',
    iconWrap: 'border-sky-300/30 bg-sky-300/10 text-sky-200',
    border: 'border-sky-300/25',
    progress: 'bg-sky-300/75',
    icon: <Info size={16} />,
  },
};

export const ToastViewport: React.FC = () => {
  const { toasts, dismiss } = useNotifications();
  const reduceMotion = useReducedMotion();

  return (
    <div
      aria-label="Notificaciones"
      className="pointer-events-none fixed top-20 right-4 z-[90] flex w-[calc(100vw-2rem)] max-w-[360px] flex-col gap-2.5"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => {
          const style = VARIANT_STYLES[item.variant];
          const roleMeta = NOTIFICATION_ROLE_META[item.role];

          return (
            <motion.div
              key={item.id}
              layout={!reduceMotion}
              data-notification-role={item.role}
              data-notification-variant={item.variant}
              role={item.variant === 'error' ? 'alert' : 'status'}
              aria-live={item.variant === 'error' ? 'assertive' : 'polite'}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 36, scale: 0.96 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 40, scale: 0.95 }}
              transition={
                reduceMotion
                  ? { duration: 0.12 }
                  : { type: 'spring', stiffness: 440, damping: 30, mass: 0.75 }
              }
              className={`pointer-events-auto relative overflow-hidden rounded-2xl border ${style.border} bg-[#141714]/95 shadow-[0_18px_42px_rgba(0,0,0,0.72)] backdrop-blur-xl`}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-1 ${style.accentBar}`}
              />

              <div className="flex items-start gap-3 py-3 pl-4 pr-3">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${style.iconWrap}`}
                >
                  {style.icon}
                </span>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider leading-none ${roleMeta.badgeClass}`}
                    >
                      {roleMeta.label}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#f3f6f2] leading-snug">
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="text-[11px] text-[#9aa69a] leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Cerrar notificación"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[#7f8c80] transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
                >
                  <X size={13} />
                </button>
              </div>

              {item.durationMs > 0 && !reduceMotion && (
                <motion.div
                  aria-hidden="true"
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: item.durationMs / 1000, ease: 'linear' }}
                  style={{ transformOrigin: 'left center' }}
                  className={`h-[2px] w-full ${style.progress}`}
                />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
