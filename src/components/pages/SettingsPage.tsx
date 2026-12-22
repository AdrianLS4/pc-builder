import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { supabase } from '../../services/supabaseClient';
import { soundEffects } from '../../utils/soundEffects';
import {
  AdminAiKeyStatus,
  DEFAULT_EXCEL_MAPPING,
  DEFAULT_SITE_SETTINGS,
  ExcelColumnMapping,
  PublicSiteSettings,
  SocialLinkItem,
  SocialPlatform,
  fetchAdminSiteSettings,
  isValidHttpsUrl,
  sanitizeWhatsappDigits,
  updateGeminiApiKey,
  updatePublicSiteSettings,
} from '../../services/siteSettingsApi';
import { ExcelMappingConfigurator } from '../admin/ExcelMappingConfigurator';

type SettingsSection = 'whatsapp' | 'socials' | 'excel' | 'security' | 'ai-key';

const SOCIAL_PLATFORM_OPTIONS: { value: SocialPlatform; label: string; placeholder: string }[] = [
  { value: 'instagram', label: 'Instagram', placeholder: 'https://www.instagram.com/tu_cuenta/' },
  { value: 'tiktok', label: 'TikTok', placeholder: 'https://www.tiktok.com/@tu_cuenta' },
  { value: 'facebook', label: 'Facebook', placeholder: 'https://www.facebook.com/tu_pagina' },
  { value: 'youtube', label: 'YouTube', placeholder: 'https://www.youtube.com/@tu_canal' },
  { value: 'x', label: 'X / Twitter', placeholder: 'https://x.com/tu_cuenta' },
  { value: 'whatsapp', label: 'Canal WhatsApp', placeholder: 'https://whatsapp.com/channel/...' },
  { value: 'telegram', label: 'Telegram', placeholder: 'https://t.me/tu_canal' },
  { value: 'web', label: 'Sitio Web', placeholder: 'https://tuweb.com' },
];

interface SettingsFieldErrorProps {
  message?: string;
}

const SettingsFieldError: React.FC<SettingsFieldErrorProps> = ({ message }) => {
  const reduceMotion = useReducedMotion();
  if (!message) return null;
  return (
    <motion.p
      role="alert"
      initial={reduceMotion ? false : { opacity: 0, y: -4, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 520, damping: 20, mass: 0.7 }
      }
      className="mt-1 inline-block text-[11px] font-medium text-red-400"
    >
      {message}
    </motion.p>
  );
};

interface BongBoxProps {
  hasError: boolean;
  pulse: number;
  className?: string;
  children: React.ReactNode;
}

const BongBox: React.FC<BongBoxProps> = ({ hasError, pulse, className, children }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!hasError || pulse === 0 || reduceMotion) return;
    const el = ref.current;
    if (!el || typeof el.animate !== 'function') return;
    el.getAnimations().forEach((anim) => anim.cancel());
    el.animate(
      [
        { transform: 'translateX(0) scale(1)' },
        { transform: 'translateX(-5px) scale(1.014)' },
        { transform: 'translateX(5px) scale(0.992)' },
        { transform: 'translateX(-3px) scale(1.006)' },
        { transform: 'translateX(0) scale(1)' },
      ],
      { duration: 360, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
    );
  }, [hasError, pulse, reduceMotion]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

interface SettingsPageProps {
  siteSettings?: PublicSiteSettings;
  onSiteSettingsUpdated?: (next: PublicSiteSettings) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  siteSettings = DEFAULT_SITE_SETTINGS,
  onSiteSettingsUpdated,
}) => {
  const { user, session, isAdmin, signOut } = useAuth();
  const { notify } = useNotifications();
  const [activeSection, setActiveSection] = useState<SettingsSection>(
    isAdmin ? 'whatsapp' : 'security',
  );
  const [pulse, setPulse] = useState(0);
  const triggerBong = () => setPulse((n) => n + 1);

  // Estado compartido de settings del backend
  const [whatsappPhone, setWhatsappPhone] = useState(siteSettings.whatsappPhone);
  const [contactEmail, setContactEmail] = useState(siteSettings.contactEmail);
  const [contactEmailError, setContactEmailError] = useState<string | null>(null);
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>(siteSettings.socialLinks);
  const [excelMapping, setExcelMapping] = useState<ExcelColumnMapping>(DEFAULT_EXCEL_MAPPING);
  const [aiKeyStatus, setAiKeyStatus] = useState<AdminAiKeyStatus>({
    hasCustomKey: false,
    maskedHint: null,
    source: 'env',
    updatedAt: null,
  });
  const [isLoadingSettings, setIsLoadingSettings] = useState(false);

  // Estados de WhatsApp
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [isSavingPhone, setIsSavingPhone] = useState(false);

  // Estados de Redes Sociales
  const [socialErrors, setSocialErrors] = useState<Record<string, { label?: string; url?: string }>>({});
  const [isSavingSocials, setIsSavingSocials] = useState(false);

  // Estados de Contraseña
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPwdFields, setShowPwdFields] = useState(false);
  const [pwdErrors, setPwdErrors] = useState<{
    current?: string;
    next?: string;
    confirm?: string;
  }>({});
  const [isSavingPwd, setIsSavingPwd] = useState(false);

  // Estados de Clave de IA (Gemini)
  const [newGeminiKey, setNewGeminiKey] = useState('');
  const [aiVerifyPassword, setAiVerifyPassword] = useState('');
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [aiErrors, setAiErrors] = useState<{ key?: string; password?: string }>({});
  const [isSavingAiKey, setIsSavingAiKey] = useState(false);

  useEffect(() => {
    setWhatsappPhone(siteSettings.whatsappPhone);
    setContactEmail(siteSettings.contactEmail);
    setSocialLinks(siteSettings.socialLinks);
  }, [siteSettings.whatsappPhone, siteSettings.contactEmail, siteSettings.socialLinks]);

  useEffect(() => {
    if (!isAdmin || !session?.access_token) return;
    let active = true;
    setIsLoadingSettings(true);
    fetchAdminSiteSettings(session.access_token)
      .then((data) => {
        if (!active) return;
        setWhatsappPhone(data.whatsappPhone);
        setContactEmail(data.contactEmail);
        setSocialLinks(data.socialLinks);
        setAiKeyStatus(data.aiKey);
        if (data.excelMapping) setExcelMapping(data.excelMapping);
      })
      .catch(() => {
        // Mantiene fallback local si aún no existe la migración
      })
      .finally(() => {
        if (active) setIsLoadingSettings(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin, session?.access_token]);

  const menuItems: {
    id: SettingsSection;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    adminOnly?: boolean;
  }[] = [
    {
      id: 'whatsapp',
      title: 'WhatsApp y Enlaces',
      subtitle: 'Teléfono para cotizar ensambles y productos',
      icon: <MessageCircle size={18} />,
      adminOnly: true,
    },
    {
      id: 'socials',
      title: 'Redes Sociales',
      subtitle: 'Links visibles en el pie de página',
      icon: <Share2 size={18} />,
      adminOnly: true,
    },
    {
      id: 'excel',
      title: 'Columnas de Excel',
      subtitle: 'Elegí qué columnas leer al importar',
      icon: <FileSpreadsheet size={18} />,
      adminOnly: true,
    },
    {
      id: 'security',
      title: 'Seguridad y Contraseña',
      subtitle: 'Cambiar clave de acceso y sesión',
      icon: <ShieldCheck size={18} />,
    },
    {
      id: 'ai-key',
      title: 'Clave de IA',
      subtitle: 'Cambiar la llave del asistente inteligente',
      icon: <KeyRound size={18} />,
      adminOnly: true,
    },
  ];

  const visibleMenu = menuItems.filter((item) => !item.adminOnly || isAdmin);

  const inputBase =
    'w-full rounded-xl border bg-[#111] px-3.5 py-2.5 text-xs text-[#fafafa] placeholder:text-[#697468] focus:outline-none transition-colors';
  const getBorder = (hasErr: boolean) =>
    hasErr
      ? 'border-red-400/75 ring-1 ring-red-400/25 focus:border-red-400'
      : 'border-[#2e2e2e] focus:border-lime-300/60';

  const handleSaveWhatsapp = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = sanitizeWhatsappDigits(whatsappPhone);
    if (digits.length < 8 || digits.length > 15) {
      setPhoneError('Usá 8 a 15 dígitos con código de país');
      triggerBong();
      return;
    }
    if (!session?.access_token) {
      setPhoneError('Sesión expirada');
      triggerBong();
      return;
    }

    setPhoneError(null);
    setIsSavingPhone(true);
    try {
      const updated = await updatePublicSiteSettings(session.access_token, {
        whatsappPhone: digits,
        contactEmail: contactEmail.trim() || DEFAULT_SITE_SETTINGS.contactEmail,
        socialLinks,
      });
      setWhatsappPhone(updated.whatsappPhone);
      onSiteSettingsUpdated?.(updated);
      soundEffects.playSuccessChime();
      notify({
        role: 'settings',
        variant: 'success',
        title: 'WhatsApp actualizado',
        description: `Los enlaces ahora apuntan a wa.me/${updated.whatsappPhone}.`,
      });
    } catch (err) {
      setPhoneError(err instanceof Error ? err.message : 'Error al guardar');
      triggerBong();
    } finally {
      setIsSavingPhone(false);
    }
  };

  const handleAddSocialLink = () => {
    if (socialLinks.length >= 10) return;
    soundEffects.playClick();
    setSocialLinks((prev) => [
      ...prev,
      {
        id: `social-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        platform: 'instagram',
        label: '',
        url: '',
      },
    ]);
  };

  const handleUpdateSocialField = (
    id: string,
    field: 'platform' | 'label' | 'url',
    value: string,
  ) => {
    setSocialLinks((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === 'platform') {
          const nextPlatform = value as SocialPlatform;
          const preset = SOCIAL_PLATFORM_OPTIONS.find((p) => p.value === nextPlatform);
          return {
            ...item,
            platform: nextPlatform,
            label: item.label.trim() ? item.label : preset?.label ?? '',
          };
        }
        return { ...item, [field]: value };
      }),
    );
    setSocialErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleRemoveSocialLink = (id: string) => {
    soundEffects.playClick();
    setSocialLinks((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveSocials = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, { label?: string; url?: string }> = {};

    for (const item of socialLinks) {
      const err: { label?: string; url?: string } = {};
      if (!item.label.trim()) err.label = 'Falta el nombre';
      if (!item.url.trim()) err.url = 'Falta el enlace';
      else if (!isValidHttpsUrl(item.url)) err.url = 'Debe iniciar con https://';
      if (err.label || err.url) nextErrors[item.id] = err;
    }

    const trimmedEmail = contactEmail.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    if (!emailValid) {
      setContactEmailError('Ingresá un correo válido');
    } else {
      setContactEmailError(null);
    }

    if (Object.keys(nextErrors).length > 0 || !emailValid) {
      setSocialErrors(nextErrors);
      triggerBong();
      return;
    }

    if (!session?.access_token) return;
    setSocialErrors({});
    setContactEmailError(null);
    setIsSavingSocials(true);

    try {
      const cleanedLinks = socialLinks.map((item) => ({
        ...item,
        label: item.label.trim(),
        url: item.url.trim(),
      }));
      const digits = sanitizeWhatsappDigits(whatsappPhone) || DEFAULT_SITE_SETTINGS.whatsappPhone;
      const updated = await updatePublicSiteSettings(session.access_token, {
        whatsappPhone: digits,
        contactEmail: trimmedEmail,
        socialLinks: cleanedLinks,
      });
      setContactEmail(updated.contactEmail);
      setSocialLinks(updated.socialLinks);
      onSiteSettingsUpdated?.(updated);
      soundEffects.playSuccessChime();
      notify({
        role: 'settings',
        variant: 'success',
        title: 'Redes y correo guardados',
        description: `Correo activo: ${updated.contactEmail}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar';
      const firstId = socialLinks[0]?.id ?? 'general';
      setSocialErrors({ [firstId]: { url: msg } });
      triggerBong();
    } finally {
      setIsSavingSocials(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrs: { current?: string; next?: string; confirm?: string } = {};

    if (currentPwd.length < 6) nextErrs.current = 'Ingresá tu contraseña actual';
    if (newPwd.length < 8) nextErrs.next = 'Mínimo 8 caracteres';
    if (confirmPwd !== newPwd) nextErrs.confirm = 'No coinciden';

    if (Object.keys(nextErrs).length > 0) {
      setPwdErrors(nextErrs);
      triggerBong();
      return;
    }

    if (!user?.email) {
      setPwdErrors({ current: 'No se encontró tu correo activo' });
      triggerBong();
      return;
    }

    setPwdErrors({});
    setIsSavingPwd(true);

    try {
      // 1. Re-autenticar con contraseña actual (impide cambios en sesiones dejadas abiertas)
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPwd,
      });
      if (signInErr) {
        setPwdErrors({ current: 'Contraseña actual incorrecta' });
        triggerBong();
        return;
      }

      // 2. Actualizar contraseña en Supabase Auth
      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPwd,
      });
      if (updateErr) {
        setPwdErrors({ next: updateErr.message });
        triggerBong();
        return;
      }

      soundEffects.playSuccessChime();
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      notify({
        role: 'security',
        variant: 'success',
        title: 'Contraseña actualizada',
        description: 'Tu nueva clave de acceso ya está activa.',
      });
    } finally {
      setIsSavingPwd(false);
    }
  };

  const handleSaveAiKey = async (resetToDefault = false) => {
    const nextErrs: { key?: string; password?: string } = {};

    if (!resetToDefault) {
      const trimmedKey = newGeminiKey.trim();
      if (trimmedKey.length < 20) nextErrs.key = 'Esa clave es muy corta';
      else if (/\s/.test(trimmedKey)) nextErrs.key = 'No puede tener espacios';
    }
    if (aiVerifyPassword.length < 6) {
      nextErrs.password = 'Confirmá tu contraseña actual';
    }

    if (Object.keys(nextErrs).length > 0) {
      setAiErrors(nextErrs);
      triggerBong();
      return;
    }

    if (!session?.access_token) {
      setAiErrors({ password: 'Sesión expirada' });
      triggerBong();
      return;
    }

    setAiErrors({});
    setIsSavingAiKey(true);
    try {
      const status = await updateGeminiApiKey(session.access_token, {
        currentPassword: aiVerifyPassword,
        geminiApiKey: resetToDefault ? '' : newGeminiKey.trim(),
        resetToDefault,
      });
      setAiKeyStatus(status);
      setNewGeminiKey('');
      setAiVerifyPassword('');
      soundEffects.playSuccessChime();
      notify({
        role: 'security',
        variant: 'success',
        title: resetToDefault ? 'Clave restaurada' : 'Clave de IA guardada',
        description: resetToDefault
          ? 'Volvimos a usar la clave predeterminada.'
          : 'Ya quedó protegida y activa.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo guardar';
      if (msg.toLowerCase().includes('contraseña')) {
        setAiErrors({ password: 'Contraseña incorrecta' });
      } else {
        setAiErrors({ key: msg });
      }
      triggerBong();
    } finally {
      setIsSavingAiKey(false);
    }
  };

  const cleanPreviewDigits = sanitizeWhatsappDigits(whatsappPhone);

  return (
    <div className="w-full py-8 md:py-12">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar estilo Facebook Settings */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl border border-[#2a2a2a] bg-[#161616]/90 backdrop-blur-md p-4 space-y-4">
            <div className="px-2 pt-1 pb-3 border-b border-[#262626] space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-lime-300">
                Configuración · Mundo IRE
              </span>
              <h1 className="text-xl font-semibold text-[#fafafa] tracking-tight">
                Centro de Control
              </h1>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="truncate text-xs font-mono text-[#9aa69a]">
                  {user?.email ?? 'Sesión activa'}
                </span>
                <span className="shrink-0 rounded-full border border-lime-300/30 bg-lime-300/10 px-2.5 py-0.5 text-[10px] font-mono text-lime-200">
                  {isAdmin ? 'Admin' : 'Usuario'}
                </span>
              </div>
            </div>

            <nav aria-label="Secciones de configuración" className="space-y-1.5">
              {visibleMenu.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      soundEffects.playClick();
                      setActiveSection(item.id);
                    }}
                    className={`w-full flex items-center gap-3 rounded-xl border px-3 py-3 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-lime-300/35 bg-lime-300/[0.10] text-[#fafafa]'
                        : 'border-transparent bg-transparent text-[#b4beb3] hover:bg-white/[0.04] hover:text-white'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        active
                          ? 'border-lime-300/35 bg-lime-300/15 text-lime-300'
                          : 'border-white/10 bg-[#111] text-[#8b968a]'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{item.title}</p>
                      <p className="truncate text-[11px] text-[#7e8a7e]">{item.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-[#262626]">
              <button
                type="button"
                onClick={async () => {
                  soundEffects.playClick();
                  await signOut();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-red-500/25 bg-red-950/20 px-3 py-2.5 text-xs font-medium text-red-300 hover:bg-red-950/40 transition-colors cursor-pointer"
              >
                <LogOut size={14} />
                Cerrar Sesión
              </button>
            </div>
          </aside>

          {/* Panel de Contenido Derecho */}
          <section className="lg:col-span-8 rounded-2xl border border-[#2a2a2a] bg-[#161616]/90 backdrop-blur-md p-6 sm:p-7">
            {activeSection === 'whatsapp' && isAdmin && (
              <form onSubmit={handleSaveWhatsapp} noValidate className="space-y-5">
                <div className="pb-4 border-b border-[#262626] flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-[#fafafa]">
                      WhatsApp de Ventas y Ensambles
                    </h2>
                    <p className="text-xs text-[#8f9b8e] mt-1">
                      Este número se usa en todos los botones de cotización de ensambles y productos.
                    </p>
                  </div>
                  {isLoadingSettings && (
                    <span className="text-[10px] font-mono text-[#898989]">Sincronizando...</span>
                  )}
                </div>

                <BongBox hasError={Boolean(phoneError)} pulse={pulse}>
                  <label className="block text-xs text-[#b4b4b4] mb-1.5">
                    Número de WhatsApp (con código de país, sin +) *
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={whatsappPhone}
                    onChange={(e) => {
                      setWhatsappPhone(e.target.value);
                      setPhoneError(null);
                    }}
                    placeholder="Ej. 584241734756"
                    className={`${inputBase} font-mono ${getBorder(Boolean(phoneError))}`}
                  />
                  <SettingsFieldError message={phoneError ?? undefined} />
                </BongBox>

                <div className="rounded-xl border border-white/[0.08] bg-[#111] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block text-[10px] font-mono uppercase tracking-wider text-[#7e8a7e]">
                      Vista previa del enlace
                    </span>
                    <p className="mt-0.5 truncate font-mono text-xs text-lime-200">
                      https://wa.me/{cleanPreviewDigits || '584241734756'}
                    </p>
                  </div>
                  {cleanPreviewDigits.length >= 8 && (
                    <a
                      href={`https://wa.me/${cleanPreviewDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-lime-300/25 bg-lime-300/10 px-3 py-1.5 text-[11px] font-medium text-lime-200 hover:bg-lime-300/20 self-start sm:self-auto"
                    >
                      Probar link
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSavingPhone}
                    className="px-5 py-2.5 rounded-xl bg-[#c5e964] hover:bg-[#d8f685] disabled:opacity-50 text-[#17200b] text-xs font-bold transition-colors cursor-pointer"
                  >
                    {isSavingPhone ? 'Guardando...' : 'Guardar número'}
                  </button>
                </div>
              </form>
            )}

            {activeSection === 'socials' && isAdmin && (
              <form onSubmit={handleSaveSocials} noValidate className="space-y-5">
                <div className="pb-4 border-b border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-[#fafafa]">Redes Sociales</h2>
                    <p className="text-xs text-[#8f9b8e] mt-1">
                      Elegí las redes que aparecen abajo en tu página. Cada enlace debe empezar con <code className="font-mono text-lime-200">https://</code>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSocialLink}
                    disabled={socialLinks.length >= 10}
                    className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-lime-300/30 bg-lime-300/10 px-3 py-2 text-xs font-semibold text-lime-200 hover:bg-lime-300/20 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus size={14} />
                    Agregar red
                  </button>
                </div>

                <BongBox
                  hasError={Boolean(contactEmailError)}
                  pulse={pulse}
                  className="rounded-xl border border-[#262626] bg-[#111]/80 p-4 space-y-2"
                >
                  <label className="block text-xs font-medium text-[#d4ddd0]">
                    Correo de contacto público *
                  </label>
                  <p className="text-[11px] text-[#7f8a7e]">
                    Se muestra en la página de Contacto, avisos legales y recibe las consultas del formulario.
                  </p>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => {
                      setContactEmail(e.target.value);
                      if (contactEmailError) setContactEmailError(null);
                    }}
                    placeholder="Ej. mundo.ire@gmail.com"
                    className={`${inputBase} font-mono ${getBorder(Boolean(contactEmailError))}`}
                  />
                  <SettingsFieldError message={contactEmailError ?? undefined} />
                </BongBox>

                <div className="space-y-3">
                  {socialLinks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#2e2e2e] bg-[#111]/60 p-6 text-center text-xs text-[#89958a]">
                      No hay redes cargadas. Tocá “Agregar red” para sumar una.
                    </div>
                  ) : (
                    socialLinks.map((item) => {
                      const err = socialErrors[item.id];
                      const preset = SOCIAL_PLATFORM_OPTIONS.find(
                        (p) => p.value === item.platform,
                      );
                      return (
                        <BongBox
                          key={item.id}
                          hasError={Boolean(err)}
                          pulse={pulse}
                          className="rounded-xl border border-[#262626] bg-[#111]/80 p-3.5 space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start">
                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-mono uppercase text-[#7f8a7e] mb-1">
                                Red
                              </label>
                              <select
                                value={item.platform}
                                onChange={(e) =>
                                  handleUpdateSocialField(item.id, 'platform', e.target.value)
                                }
                                className={`${inputBase} cursor-pointer ${getBorder(false)}`}
                              >
                                {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-mono uppercase text-[#7f8a7e] mb-1">
                                Nombre visible *
                              </label>
                              <input
                                type="text"
                                value={item.label}
                                onChange={(e) =>
                                  handleUpdateSocialField(item.id, 'label', e.target.value)
                                }
                                placeholder={preset?.label ?? 'Instagram'}
                                className={`${inputBase} ${getBorder(Boolean(err?.label))}`}
                              />
                              <SettingsFieldError message={err?.label} />
                            </div>

                            <div className="sm:col-span-5">
                              <label className="block text-[10px] font-mono uppercase text-[#7f8a7e] mb-1">
                                Enlace de tu perfil *
                              </label>
                              <input
                                type="url"
                                value={item.url}
                                onChange={(e) =>
                                  handleUpdateSocialField(item.id, 'url', e.target.value)
                                }
                                placeholder={preset?.placeholder ?? 'https://...'}
                                className={`${inputBase} font-mono ${getBorder(Boolean(err?.url))}`}
                              />
                              <SettingsFieldError message={err?.url} />
                            </div>

                            <div className="sm:col-span-1 flex sm:justify-end sm:pt-5">
                              <button
                                type="button"
                                onClick={() => handleRemoveSocialLink(item.id)}
                                title="Eliminar red"
                                aria-label="Eliminar red"
                                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#181818] text-[#89958a] hover:border-red-400/35 hover:text-red-300 transition-colors cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </BongBox>
                      );
                    })
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSavingSocials}
                    className="px-5 py-2.5 rounded-xl bg-[#c5e964] hover:bg-[#d8f685] disabled:opacity-50 text-[#17200b] text-xs font-bold transition-colors cursor-pointer"
                  >
                    {isSavingSocials ? 'Guardando...' : 'Guardar redes'}
                  </button>
                </div>
              </form>
            )}

            {activeSection === 'excel' && isAdmin && (
              <ExcelMappingConfigurator
                accessToken={session?.access_token}
                initialMapping={excelMapping}
                onSaved={setExcelMapping}
              />
            )}

            {activeSection === 'security' && (
              <form onSubmit={handleChangePassword} noValidate className="space-y-5">
                <div className="pb-4 border-b border-[#262626] flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-[#fafafa]">
                      Seguridad y Contraseña
                    </h2>
                    <p className="text-xs text-[#8f9b8e] mt-1">
                      Para proteger la cuenta, siempre verificamos tu contraseña actual antes de cambiarla.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPwdFields((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#2e2e2e] bg-[#111] px-3 py-1.5 text-[11px] text-[#b4beb3] hover:text-white cursor-pointer"
                  >
                    {showPwdFields ? <EyeOff size={13} /> : <Eye size={13} />}
                    {showPwdFields ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>

                <BongBox hasError={Boolean(pwdErrors.current)} pulse={pulse}>
                  <label className="block text-xs text-[#b4b4b4] mb-1">
                    Contraseña actual *
                  </label>
                  <input
                    type={showPwdFields ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={currentPwd}
                    onChange={(e) => {
                      setCurrentPwd(e.target.value);
                      setPwdErrors((prev) => ({ ...prev, current: undefined }));
                    }}
                    placeholder="Tu contraseña actual"
                    className={`${inputBase} ${getBorder(Boolean(pwdErrors.current))}`}
                  />
                  <SettingsFieldError message={pwdErrors.current} />
                </BongBox>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <BongBox hasError={Boolean(pwdErrors.next)} pulse={pulse}>
                    <label className="block text-xs text-[#b4b4b4] mb-1">
                      Nueva contraseña *
                    </label>
                    <input
                      type={showPwdFields ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={newPwd}
                      onChange={(e) => {
                        setNewPwd(e.target.value);
                        setPwdErrors((prev) => ({ ...prev, next: undefined }));
                      }}
                      placeholder="Mínimo 8 caracteres"
                      className={`${inputBase} ${getBorder(Boolean(pwdErrors.next))}`}
                    />
                    <SettingsFieldError message={pwdErrors.next} />
                  </BongBox>

                  <BongBox hasError={Boolean(pwdErrors.confirm)} pulse={pulse}>
                    <label className="block text-xs text-[#b4b4b4] mb-1">
                      Confirmar contraseña *
                    </label>
                    <input
                      type={showPwdFields ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPwd}
                      onChange={(e) => {
                        setConfirmPwd(e.target.value);
                        setPwdErrors((prev) => ({ ...prev, confirm: undefined }));
                      }}
                      placeholder="Repetí la nueva contraseña"
                      className={`${inputBase} ${getBorder(Boolean(pwdErrors.confirm))}`}
                    />
                    <SettingsFieldError message={pwdErrors.confirm} />
                  </BongBox>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isSavingPwd}
                    className="px-5 py-2.5 rounded-xl bg-[#c5e964] hover:bg-[#d8f685] disabled:opacity-50 text-[#17200b] text-xs font-bold transition-colors cursor-pointer"
                  >
                    {isSavingPwd ? 'Verificando...' : 'Actualizar contraseña'}
                  </button>
                </div>
              </form>
            )}

            {activeSection === 'ai-key' && isAdmin && (
              <div className="space-y-5">
                <div className="pb-4 border-b border-[#262626]">
                  <h2 className="text-lg font-semibold text-[#fafafa]">
                    Clave del Asistente IA
                  </h2>
                  <p className="text-xs text-[#8f9b8e] mt-1">
                    Tu clave queda guardada de forma segura y oculta. Para cambiarla te pedimos tu contraseña.
                  </p>
                </div>

                {/* Estado actual de la clave */}
                <div className="rounded-xl border border-white/[0.08] bg-[#111] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-lime-300/25 bg-lime-300/10 text-lime-300">
                      <Lock size={17} />
                    </span>
                    <div>
                      <span className="block text-xs font-semibold text-[#fafafa]">
                        {aiKeyStatus.source === 'custom'
                          ? 'Usando tu clave propia'
                          : 'Usando clave predeterminada'}
                      </span>
                      <span className="block font-mono text-[11px] text-[#8d9a8c] mt-0.5">
                        {aiKeyStatus.maskedHint ?? 'Oculta por seguridad'}
                      </span>
                    </div>
                  </div>
                  <span className="self-start sm:self-auto rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-mono text-emerald-300">
                    Protegida
                  </span>
                </div>

                <div className="space-y-4">
                  <BongBox hasError={Boolean(aiErrors.key)} pulse={pulse}>
                    <label className="block text-xs text-[#b4b4b4] mb-1">
                      Nueva clave de IA *
                    </label>
                    <div className="relative">
                      <input
                        type={showGeminiKey ? 'text' : 'password'}
                        value={newGeminiKey}
                        onChange={(e) => {
                          setNewGeminiKey(e.target.value);
                          setAiErrors((prev) => ({ ...prev, key: undefined }));
                        }}
                        placeholder="Pegá aquí tu nueva clave..."
                        className={`${inputBase} font-mono pr-10 ${getBorder(Boolean(aiErrors.key))}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowGeminiKey((v) => !v)}
                        aria-label={showGeminiKey ? 'Ocultar clave' : 'Mostrar clave'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7f8c80] hover:text-white cursor-pointer"
                      >
                        {showGeminiKey ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    <SettingsFieldError message={aiErrors.key} />
                  </BongBox>

                  <BongBox hasError={Boolean(aiErrors.password)} pulse={pulse}>
                    <label className="block text-xs text-[#b4b4b4] mb-1">
                      Confirmá tu contraseña de administrador *
                    </label>
                    <input
                      type="password"
                      autoComplete="current-password"
                      value={aiVerifyPassword}
                      onChange={(e) => {
                        setAiVerifyPassword(e.target.value);
                        setAiErrors((prev) => ({ ...prev, password: undefined }));
                      }}
                      placeholder="Requerida para autorizar el cambio"
                      className={`${inputBase} ${getBorder(Boolean(aiErrors.password))}`}
                    />
                    <SettingsFieldError message={aiErrors.password} />
                  </BongBox>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                  {aiKeyStatus.hasCustomKey && (
                    <button
                      type="button"
                      disabled={isSavingAiKey}
                      onClick={() => void handleSaveAiKey(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#333] bg-[#1c1c1c] hover:border-amber-300/40 text-xs font-medium text-[#d4ddd0] disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw size={13} />
                      Restaurar por defecto
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isSavingAiKey}
                    onClick={() => void handleSaveAiKey(false)}
                    className="px-5 py-2.5 rounded-xl bg-[#c5e964] hover:bg-[#d8f685] disabled:opacity-50 text-[#17200b] text-xs font-bold transition-colors cursor-pointer"
                  >
                    {isSavingAiKey ? 'Guardando...' : 'Guardar nueva clave'}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
