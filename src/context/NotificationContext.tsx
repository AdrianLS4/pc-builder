import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

export type NotificationRole =
  | 'system'
  | 'catalog'
  | 'security'
  | 'settings'
  | 'builder';

export type NotificationVariant = 'success' | 'error' | 'warning' | 'info';

export interface NotificationInput {
  role: NotificationRole;
  variant: NotificationVariant;
  title: string;
  description?: string;
  durationMs?: number;
}

export interface AppNotification extends NotificationInput {
  id: string;
  durationMs: number;
  createdAt: string;
}

export const NOTIFICATION_ROLE_META: Record<
  NotificationRole,
  { label: string; badgeClass: string }
> = {
  catalog: {
    label: 'Catálogo',
    badgeClass: 'border-lime-300/30 bg-lime-300/10 text-lime-200',
  },
  security: {
    label: 'Seguridad',
    badgeClass: 'border-amber-300/30 bg-amber-300/10 text-amber-200',
  },
  settings: {
    label: 'Configuración',
    badgeClass: 'border-sky-300/30 bg-sky-300/10 text-sky-200',
  },
  builder: {
    label: 'Ensamble',
    badgeClass: 'border-emerald-300/30 bg-emerald-300/10 text-emerald-200',
  },
  system: {
    label: 'Sistema',
    badgeClass: 'border-white/15 bg-white/10 text-[#d4ddd0]',
  },
};

const MAX_VISIBLE_TOASTS = 4;
const MAX_HISTORY_ITEMS = 30;

export function createNotificationRecord(input: NotificationInput): AppNotification {
  const defaultDuration = input.variant === 'error' ? 5800 : 4200;
  return {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role: input.role,
    variant: input.variant,
    title: input.title.trim(),
    ...(input.description?.trim() ? { description: input.description.trim() } : {}),
    durationMs: input.durationMs ?? defaultDuration,
    createdAt: new Date().toISOString(),
  };
}

interface NotificationContextValue {
  toasts: AppNotification[];
  history: AppNotification[];
  notify: (input: NotificationInput) => string;
  dismiss: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<AppNotification[]>([]);
  const [history, setHistory] = useState<AppNotification[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (input: NotificationInput): string => {
      const record = createNotificationRecord(input);

      setToasts((prev) => [record, ...prev].slice(0, MAX_VISIBLE_TOASTS));
      setHistory((prev) => [record, ...prev].slice(0, MAX_HISTORY_ITEMS));

      if (record.durationMs > 0 && typeof window !== 'undefined') {
        const timerId = window.setTimeout(() => {
          dismiss(record.id);
        }, record.durationMs);
        timersRef.current.set(record.id, timerId);
      }

      return record.id;
    },
    [dismiss],
  );

  const clearAll = useCallback(() => {
    timersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  const value = useMemo<NotificationContextValue>(
    () => ({ toasts, history, notify, dismiss, clearAll }),
    [toasts, history, notify, dismiss, clearAll],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications debe usarse dentro de NotificationProvider');
  }
  return ctx;
}
