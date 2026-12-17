import React, { useEffect, useState } from 'react';
import { Cookie, Settings2, X } from 'lucide-react';
import { soundEffects } from '../../utils/soundEffects';
import {
  buildCookieConsent,
  CookieConsentPreferences,
} from '../../utils/cookieConsentStorage';

interface CookieConsentBannerProps {
  isOpen: boolean;
  initialConsent: CookieConsentPreferences | null;
  onSave: (consent: CookieConsentPreferences) => void;
  onClose: () => void;
  onViewPolicy: () => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  isOpen,
  initialConsent,
  onSave,
  onClose,
  onViewPolicy,
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const [preferences, setPreferences] = useState(initialConsent?.preferences ?? true);
  const [analytics, setAnalytics] = useState(initialConsent?.analytics ?? false);

  useEffect(() => {
    if (!isOpen) return;
    setShowSettings(false);
    setPreferences(initialConsent?.preferences ?? true);
    setAnalytics(initialConsent?.analytics ?? false);
  }, [isOpen, initialConsent]);

  if (!isOpen) return null;

  const commit = (opts: { preferences: boolean; analytics: boolean }) => {
    soundEffects.playClick();
    onSave(buildCookieConsent(opts));
  };

  return (
    <aside
      role="dialog"
      aria-label="Preferencias de cookies y privacidad"
      className="fixed bottom-3 inset-x-3 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-full sm:max-w-[430px] z-[75] rounded-2xl border border-lime-300/25 bg-[#121611]/95 p-5 shadow-2xl shadow-black/70 backdrop-blur-xl text-[#eef2e6]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-lime-300/25 bg-lime-300/[0.1] text-lime-300">
            <Cookie size={16} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-white">Privacidad y Cookies</h2>
            <p className="text-[10px] font-mono uppercase tracking-wider text-[#9db086]">
              Mundo IRE
            </p>
          </div>
        </div>
        {initialConsent && (
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              onClose();
            }}
            aria-label="Cerrar panel de cookies"
            className="rounded-lg p-1.5 text-[#9aa694] transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {!showSettings ? (
        <>
          <p className="mt-3 text-xs leading-relaxed text-[#c6cebf]">
            Utilizamos almacenamiento técnico esencial para el configurador, guardar tu borrador entre recargas y medir el uso del sitio si nos autorizás. Podés consultar nuestra{' '}
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                onViewPolicy();
              }}
              className="font-medium text-lime-300 underline underline-offset-2 hover:text-lime-200 cursor-pointer"
            >
              Política de Cookies
            </button>
            .
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => commit({ preferences: true, analytics: true })}
              className="flex-1 min-w-[125px] rounded-xl bg-[#c5e964] px-3.5 py-2 text-xs font-bold text-[#17200b] transition-colors hover:bg-[#d8f685] cursor-pointer"
            >
              Aceptar todas
            </button>
            <button
              type="button"
              onClick={() => commit({ preferences: false, analytics: false })}
              className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#dde4d6] transition-colors hover:border-white/25 hover:bg-white/[0.08] cursor-pointer"
            >
              Solo esenciales
            </button>
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setShowSettings(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs font-medium text-[#b5c0ae] transition-colors hover:border-lime-300/35 hover:text-lime-200 cursor-pointer"
            >
              <Settings2 size={13} aria-hidden="true" />
              Configurar
            </button>
          </div>
        </>
      ) : (
        <div className="mt-3.5 space-y-3">
          <div className="rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div>
              <span className="block text-xs font-medium text-white">Estrictamente necesarias</span>
              <span className="block text-[11px] text-[#9aa694]">Compatibilidad, sesión y seguridad.</span>
            </div>
            <span className="shrink-0 rounded-full border border-lime-300/30 bg-lime-300/10 px-2.5 py-0.5 text-[10px] font-mono text-lime-300">
              Activas
            </span>
          </div>

          <label className="rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <span className="block text-xs font-medium text-white">Preferencias y borrador</span>
              <span className="block text-[11px] text-[#9aa694]">Conserva tu ensamble actual y builds recientes.</span>
            </div>
            <input
              type="checkbox"
              checked={preferences}
              onChange={(e) => setPreferences(e.target.checked)}
              className="h-4 w-4 accent-[#c5e964] cursor-pointer"
            />
          </label>

          <label className="rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <span className="block text-xs font-medium text-white">Métricas de rendimiento</span>
              <span className="block text-[11px] text-[#9aa694]">Ayuda a mejorar el asistente sin rastreo publicitario.</span>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="h-4 w-4 accent-[#c5e964] cursor-pointer"
            />
          </label>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => commit({ preferences, analytics })}
              className="flex-1 rounded-xl bg-[#c5e964] px-3.5 py-2 text-xs font-bold text-[#17200b] transition-colors hover:bg-[#d8f685] cursor-pointer"
            >
              Guardar preferencias
            </button>
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setShowSettings(false);
              }}
              className="rounded-xl border border-white/15 px-3.5 py-2 text-xs font-medium text-[#c6cebf] transition-colors hover:bg-white/[0.06] cursor-pointer"
            >
              Volver
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
