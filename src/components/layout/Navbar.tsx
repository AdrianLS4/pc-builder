import React, { useLayoutEffect, useRef, useState } from 'react';
import { ActivePage, BuildConfiguration } from '../../types/pcBuilder';
import { soundEffects } from '../../utils/soundEffects';
import { useAuth } from '../../context/AuthContext';

interface NavbarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  build: BuildConfiguration;
}

function animateNavEl(
  el: Element | null,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation | null {
  if (!el || typeof el.animate !== 'function') return null;
  el.getAnimations().forEach((anim) => anim.cancel());
  return el.animate(keyframes, options);
}

function pulseNavButton(el: HTMLElement | null, scalePeak = 1.04) {
  if (!el || typeof el.animate !== 'function') return;
  el.getAnimations().forEach((anim) => anim.cancel());
  el.animate(
    [
      { transform: 'scale(1)' },
      { transform: `scale(${scalePeak})` },
      { transform: 'scale(1)' },
    ],
    { duration: 210, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  );
}

export const Navbar: React.FC<NavbarProps> = ({ activePage, onNavigate, build }) => {
  const { user, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(soundEffects.getMuted());

  const headerRef = useRef<HTMLElement | null>(null);
  const mobileDrawerRef = useRef<HTMLDivElement | null>(null);

  const installedCount = Object.values(build).filter(Boolean).length;

  useLayoutEffect(() => {
    animateNavEl(
      headerRef.current,
      [
        { opacity: 0, transform: 'translateY(-6px)' },
        { opacity: 1, transform: 'translateY(0px)' },
      ],
      { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
    );

    return undefined;
  }, []);

  useLayoutEffect(() => {
    if (!mobileMenuOpen) return;
    animateNavEl(
      mobileDrawerRef.current,
      [
        { opacity: 0, transform: 'translateY(-8px)' },
        { opacity: 1, transform: 'translateY(0px)' },
      ],
      { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
    );
  }, [mobileMenuOpen]);

  const toggleSound = () => {
    const next = !isMuted;
    soundEffects.setMuted(next);
    setIsMuted(next);
  };

  const navItems: { id: ActivePage; label: string; badge?: string }[] = [
    { id: 'home', label: 'Inicio' },
    { id: 'builder', label: 'Armar mi PC' },
    { id: 'guide', label: 'Guía de ensamble' },
    { id: 'how-it-works', label: 'Cómo funciona' },
    { id: 'contact', label: 'Contacto' },
  ];

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 w-full h-16 bg-[#121212]/90 backdrop-blur-md border-b border-[#2e2e2e]"
    >
      <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={(e) => {
            pulseNavButton(e.currentTarget, 1.03);
            onNavigate('home');
            soundEffects.playClick();
          }}
          className="flex items-center gap-2.5 text-left group cursor-pointer focus:outline-none shrink-0"
        >
          <div className="w-8 h-8 rounded-lg bg-[#181818] border border-[#2e2e2e] group-hover:border-[#3ecf8e] flex items-center justify-center">
            <svg
              className="w-4 h-4 text-[#3ecf8e]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
              />
            </svg>
          </div>
          <div className="leading-none">
            <span className="font-medium text-sm text-[#fafafa] tracking-tight">RigBuilder</span>
            <span className="text-xs text-[#3ecf8e] ml-1.5 font-mono">3D</span>
          </div>
        </button>

        {/* Center Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  soundEffects.playClick();
                }}
                className={`text-sm cursor-pointer py-1.5 relative flex items-center gap-1.5 whitespace-nowrap ${
                  isActive
                    ? 'text-[#fafafa] font-medium'
                    : 'text-[#b4b4b4] hover:text-[#fafafa]'
                }`}
              >
                <span>{item.label}</span>
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[9px] bg-[#1f4b37] border border-[#3ecf8e]/40 text-[#3ecf8e] rounded-full font-mono uppercase leading-none">
                    {item.badge}
                  </span>
                )}
                {item.id === 'builder' && installedCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] bg-[#242424] border border-[#393939] text-[#3ecf8e] rounded-full font-mono leading-none">
                    {installedCount}/8
                  </span>
                )}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#3ecf8e] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Action Controls (Desktop) */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {/* Sound FX Toggle Pill */}
          <button
            type="button"
            onClick={(e) => {
              pulseNavButton(e.currentTarget, 1.06);
              toggleSound();
            }}
            title={isMuted ? 'Activar Efectos de Sonido' : 'Silenciar Sonidos'}
            aria-label={isMuted ? 'Activar Efectos de Sonido' : 'Silenciar Sonidos'}
            className="w-8 h-8 rounded-full bg-[#181818] border border-[#2e2e2e] hover:border-[#393939] text-[#898989] hover:text-[#fafafa] cursor-pointer flex items-center justify-center shrink-0"
          >
            {isMuted ? (
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            )}
          </button>

          {/* GitHub Stars Pill */}
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 bg-[#242424] border border-[#2e2e2e] rounded-full text-xs text-[#fafafa] shrink-0">
            <svg className="w-3.5 h-3.5 text-[#fafafa]" fill="currentColor" viewBox="0 0 24 24">
              <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
            </svg>
            <span className="font-mono text-[11px] text-[#b4b4b4] flex items-center gap-1">
              <span>4.9k</span>
              <svg className="w-3 h-3 text-[#3ecf8e]" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            </span>
          </div>

          {/* Admin Controls when logged in */}
          {user ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onNavigate('admin');
                  soundEffects.playClick();
                }}
                className={`px-3 py-1.5 text-xs rounded-full border cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  activePage === 'admin'
                    ? 'bg-[#1f4b37] border-[#3ecf8e] text-[#3ecf8e]'
                    : 'bg-[#181818] border-[#2e2e2e] hover:border-[#393939] text-[#b4b4b4] hover:text-[#fafafa]'
                }`}
              >
                <span>Artículos</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onNavigate('settings');
                  soundEffects.playClick();
                }}
                title="Configuración"
                aria-label="Configuración"
                className={`w-8 h-8 rounded-full border cursor-pointer flex items-center justify-center shrink-0 ${
                  activePage === 'settings'
                    ? 'bg-[#1f4b37] border-[#3ecf8e] text-[#3ecf8e]'
                    : 'bg-[#181818] border-[#2e2e2e] hover:border-[#393939] text-[#b4b4b4] hover:text-[#fafafa]'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>

              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  onNavigate('home');
                  soundEffects.playClick();
                }}
                className="px-3 py-1.5 text-xs text-red-400 hover:text-red-300 bg-red-950/20 hover:bg-red-950/40 border border-red-500/30 rounded-full cursor-pointer whitespace-nowrap"
              >
                Cerrar Sesión
              </button>
            </div>
          ) : null}

          {/* CTA principal: una sola acción primaria por vista */}
          <button
            type="button"
            onClick={(e) => {
              pulseNavButton(e.currentTarget, 1.03);
              onNavigate('builder');
              soundEffects.playClick();
            }}
            className={`h-9 px-4 rounded-full border font-semibold text-xs cursor-pointer flex items-center justify-center gap-2 shrink-0 whitespace-nowrap ${
              activePage === 'builder'
                ? 'bg-[#3ecf8e] border-[#fafafa]/40 text-[#121212] shadow-md shadow-[#3ecf8e]/25'
                : 'bg-[#3ecf8e] hover:bg-[#3ecf8e]/90 border-[#3ecf8e] text-[#121212] shadow-md shadow-[#3ecf8e]/15'
            }`}
          >
            <svg
              className="w-3.5 h-3.5 text-[#121212] shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.2"
                d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
              />
            </svg>
            <span>Armar mi PC</span>
            {installedCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-full bg-[#121212]/15 text-[#121212] leading-none">
                {installedCount}/8
              </span>
            )}
          </button>
        </div>

        {/* Mobile Quick Actions + Hamburger */}
        <div className="md:hidden flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="Guía de ensamble"
            title="Guía de ensamble"
            onClick={(e) => {
              pulseNavButton(e.currentTarget, 1.06);
              onNavigate('guide');
              setMobileMenuOpen(false);
              soundEffects.playClick();
            }}
            className={`w-8 h-8 rounded-full border cursor-pointer flex items-center justify-center shrink-0 ${
              activePage === 'guide'
                ? 'bg-[#1b2f25] border-[#3ecf8e] text-[#3ecf8e]'
                : 'bg-[#181818] border-[#2e2e2e] text-[#3ecf8e]'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253z"
              />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Armar mi PC"
            title="Armar mi PC"
            onClick={(e) => {
              pulseNavButton(e.currentTarget, 1.06);
              onNavigate('builder');
              setMobileMenuOpen(false);
              soundEffects.playClick();
            }}
            className="h-8 px-3 rounded-full bg-[#3ecf8e] border border-[#3ecf8e] text-[#121212] font-semibold text-[11px] cursor-pointer flex items-center justify-center gap-1 shrink-0 whitespace-nowrap"
          >
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.2"
                d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
              />
            </svg>
            <span>Armar</span>
          </button>

          <button
            type="button"
            aria-label="Menú principal"
            onClick={(e) => {
              pulseNavButton(e.currentTarget, 1.06);
              setMobileMenuOpen(!mobileMenuOpen);
            }}
            className="w-8 h-8 text-[#b4b4b4] hover:text-[#fafafa] rounded-lg hover:bg-[#242424] cursor-pointer flex items-center justify-center shrink-0"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          ref={mobileDrawerRef}
          className="md:hidden bg-[#181818] border-b border-[#2e2e2e] px-4 py-3.5 space-y-2"
        >
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  setMobileMenuOpen(false);
                  soundEffects.playClick();
                }}
                className={`w-full py-2.5 px-3 rounded-lg text-sm cursor-pointer flex items-center justify-between ${
                  isActive
                    ? 'bg-[#242424] text-[#3ecf8e] font-medium'
                    : 'text-[#b4b4b4] hover:bg-[#202020] hover:text-[#fafafa]'
                }`}
              >
                <span>{item.label}</span>
                {item.badge && (
                  <span className="px-2 py-0.5 text-[10px] bg-[#1f4b37] border border-[#3ecf8e]/40 text-[#3ecf8e] rounded-full font-mono uppercase">
                    {item.badge}
                  </span>
                )}
                {item.id === 'builder' && installedCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] bg-[#242424] border border-[#393939] text-[#3ecf8e] rounded-full font-mono">
                    {installedCount}/8
                  </span>
                )}
              </button>
            );
          })}

          {user ? (
            <div className="space-y-1 pt-2.5 border-t border-[#2e2e2e]">
              <button
                type="button"
                onClick={() => {
                  onNavigate('admin');
                  setMobileMenuOpen(false);
                  soundEffects.playClick();
                }}
                className="block w-full text-left py-2 px-3 rounded-lg text-sm text-[#3ecf8e] font-medium hover:bg-[#242424] cursor-pointer"
              >
                Artículos y Catálogo
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('settings');
                  setMobileMenuOpen(false);
                  soundEffects.playClick();
                }}
                className="block w-full text-left py-2 px-3 rounded-lg text-sm text-[#fafafa] font-medium hover:bg-[#242424] cursor-pointer"
              >
                Configuración y Cuenta
              </button>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  setMobileMenuOpen(false);
                  onNavigate('home');
                  soundEffects.playClick();
                }}
                className="block w-full text-left py-2 px-3 rounded-lg text-sm text-red-400 font-medium hover:bg-[#242424] cursor-pointer"
              >
                Cerrar Sesión
              </button>
            </div>
          ) : null}

          <div className="pt-2.5 flex items-center justify-between border-t border-[#2e2e2e] px-1">
            <button
              type="button"
              onClick={toggleSound}
              className="text-xs text-[#b4b4b4] flex items-center gap-2 py-1 cursor-pointer"
            >
              <span>Efectos de sonido:</span>
              <span className={isMuted ? 'text-red-400' : 'text-[#3ecf8e]'}>
                {isMuted ? 'Silenciado' : 'Activo'}
              </span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};