import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { soundEffects } from '../../utils/soundEffects';

interface LoginPageProps {
  onSuccess: () => void;
  onCancel?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess, onCancel }) => {
  const { signIn } = useAuth();
  const { notify } = useNotifications();
  const reduceMotion = useReducedMotion();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    identifier?: string;
    password?: string;
  }>({});
  const [pulse, setPulse] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const idBoxRef = useRef<HTMLDivElement | null>(null);
  const pwdBoxRef = useRef<HTMLDivElement | null>(null);

  const triggerBong = () => setPulse((n) => n + 1);

  useEffect(() => {
    if (pulse === 0 || reduceMotion) return;
    const targets: (HTMLDivElement | null)[] = [];
    if (fieldErrors.identifier) targets.push(idBoxRef.current);
    if (fieldErrors.password) targets.push(pwdBoxRef.current);

    for (const el of targets) {
      if (!el || typeof el.animate !== 'function') continue;
      el.getAnimations().forEach((anim) => anim.cancel());
      el.animate(
        [
          { transform: 'translateX(0) scale(1)' },
          { transform: 'translateX(-5px) scale(1.015)' },
          { transform: 'translateX(5px) scale(0.992)' },
          { transform: 'translateX(-3px) scale(1.006)' },
          { transform: 'translateX(0) scale(1)' },
        ],
        { duration: 360, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
      );
    }
  }, [pulse, fieldErrors.identifier, fieldErrors.password, reduceMotion]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrs: { identifier?: string; password?: string } = {};
    if (!identifier.trim()) nextErrs.identifier = 'Ingresá tu usuario o correo';
    if (!password) nextErrs.password = 'Ingresá tu contraseña';

    if (Object.keys(nextErrs).length > 0) {
      setFieldErrors(nextErrs);
      triggerBong();
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    soundEffects.playClick();

    const { error } = await signIn(identifier.trim(), password);
    setIsSubmitting(false);

    if (error) {
      setFieldErrors({ password: 'Usuario o contraseña incorrectos' });
      triggerBong();
      return;
    }

    soundEffects.playSuccessChime();
    notify({
      role: 'security',
      variant: 'success',
      title: 'Sesión iniciada',
      description: 'Bienvenido al panel de administración.',
    });
    onSuccess();
  };

  return (
    <div className="min-h-[78vh] w-full flex items-center justify-center px-4 py-12">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-[400px] overflow-hidden rounded-3xl border border-white/[0.10] bg-[#141714]/88 p-7 sm:p-8 shadow-[0_28px_70px_rgba(0,0,0,0.7)] backdrop-blur-xl"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#c5e964]/70 to-transparent"
        />

        {/* Cabecera */}
        <div className="flex flex-col items-center text-center mb-7">
          <div className="h-14 w-14 overflow-hidden rounded-2xl border border-lime-300/25 shadow-lg shadow-black/40 mb-4">
            <img
              src="/assets/mundo_ire_logo.jpg"
              alt="Mundo IRE"
              className="h-full w-full object-cover"
            />
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-lime-300">
            Panel de Administración
          </span>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#fafafa]">
            Iniciar sesión
          </h1>
          <p className="mt-1 text-xs text-[#8f9b8e]">
            Ingresá tus credenciales para gestionar tu tienda.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div ref={idBoxRef}>
            <label
              htmlFor="login-identifier"
              className="block text-xs font-medium text-[#b9c4b8] mb-1.5"
            >
              Usuario o correo
            </label>
            <div className="relative">
              <Mail
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#768276]"
              />
              <input
                id="login-identifier"
                type="text"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (fieldErrors.identifier) {
                    setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                  }
                }}
                placeholder="Ej. mundoire@pcbuilder.com"
                autoComplete="username"
                spellCheck={false}
                aria-invalid={Boolean(fieldErrors.identifier)}
                className={`w-full rounded-xl border bg-[#0e110e] py-2.5 pl-10 pr-3.5 text-xs text-[#fafafa] placeholder:text-[#5d675c] focus:outline-none transition-colors ${
                  fieldErrors.identifier
                    ? 'border-red-400/75 ring-1 ring-red-400/25 focus:border-red-400'
                    : 'border-[#2c312b] focus:border-lime-300/60'
                }`}
              />
            </div>
            {fieldErrors.identifier && (
              <p role="alert" className="mt-1 text-[11px] font-medium text-red-400">
                {fieldErrors.identifier}
              </p>
            )}
          </div>

          <div ref={pwdBoxRef}>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-[#b9c4b8] mb-1.5"
            >
              Contraseña
            </label>
            <div className="relative">
              <Lock
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#768276]"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                placeholder="Tu contraseña"
                autoComplete="current-password"
                aria-invalid={Boolean(fieldErrors.password)}
                className={`w-full rounded-xl border bg-[#0e110e] py-2.5 pl-10 pr-10 text-xs text-[#fafafa] placeholder:text-[#5d675c] focus:outline-none transition-colors ${
                  fieldErrors.password
                    ? 'border-red-400/75 ring-1 ring-red-400/25 focus:border-red-400'
                    : 'border-[#2c312b] focus:border-lime-300/60'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#768276] hover:text-white transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {fieldErrors.password && (
              <p role="alert" className="mt-1 text-[11px] font-medium text-red-400">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#c5e964] hover:bg-[#d8f685] disabled:opacity-50 py-3 text-xs font-bold text-[#17200b] shadow-lg shadow-lime-400/10 transition-all cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <span className="h-3.5 w-3.5 rounded-full border-2 border-[#17200b] border-t-transparent animate-spin" />
                <span>Verificando...</span>
              </>
            ) : (
              <>
                <span>Entrar al panel</span>
                <ArrowRight size={15} />
              </>
            )}
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                onCancel();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 pt-2 text-xs text-[#899589] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>Volver a la tienda</span>
            </button>
          )}
        </form>
      </motion.div>
    </div>
  );
};
