import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Plus } from 'lucide-react';
import { soundEffects } from '../../utils/soundEffects';
import { MobileBottomSheet } from '../builder/MobileBottomSheet';

export interface BuilderStyleSelectOption {
  value: string;
  label: string;
  imageUrl?: string | null;
  fallbackImageUrl?: string | null;
  icon?: React.ReactNode;
  imageFit?: 'contain' | 'cover';
}

interface OptionAvatarProps {
  label: string;
  imageUrl?: string | null;
  fallbackImageUrl?: string | null;
  icon?: React.ReactNode;
  imageFit?: 'contain' | 'cover';
}

const OptionAvatar: React.FC<OptionAvatarProps> = ({
  label,
  imageUrl,
  fallbackImageUrl,
  icon,
  imageFit = 'contain',
}) => {
  const [primaryFailed, setPrimaryFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  useEffect(() => {
    setPrimaryFailed(false);
    setFallbackFailed(false);
  }, [imageUrl, fallbackImageUrl]);

  const showPrimary = Boolean(imageUrl) && !primaryFailed;
  const showFallback = !showPrimary && Boolean(fallbackImageUrl) && !fallbackFailed;

  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#090d0b]">
      {showPrimary && imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setPrimaryFailed(true)}
          className={
            imageFit === 'cover'
              ? 'h-full w-full object-cover'
              : 'h-6 w-6 object-contain'
          }
        />
      ) : showFallback && fallbackImageUrl ? (
        <img
          src={fallbackImageUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFallbackFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : icon ? (
        <span className="text-lime-300/85">{icon}</span>
      ) : (
        <span className="px-1 text-center font-mono text-[9px] font-semibold uppercase leading-tight text-[#9aa69a]">
          {label.slice(0, 4)}
        </span>
      )}
    </div>
  );
};

interface BuilderStyleSelectProps {
  label: string;
  placeholder: string;
  value: string;
  options: BuilderStyleSelectOption[];
  hasError?: boolean;
  savedHint?: string | null;
  searchable?: boolean;
  searchPlaceholder?: string;
  allowClear?: boolean;
  allowOther?: boolean;
  otherLabel?: string;
  otherPlaceholder?: string;
  sheetId: string;
  sheetSubtitle?: string;
  onSelect: (value: string) => void;
  onSaveOther?: (rawValue: string) => void;
  onClear?: () => void;
}

export const BuilderStyleSelect: React.FC<BuilderStyleSelectProps> = ({
  label,
  placeholder,
  value,
  options,
  hasError = false,
  savedHint,
  searchable = false,
  searchPlaceholder = 'Buscar...',
  allowClear = false,
  allowOther = false,
  otherLabel = 'Otros (escribir nuevo)',
  otherPlaceholder = 'Escribí el nombre y tocá Enter...',
  sheetId,
  sheetSubtitle,
  onSelect,
  onSaveOther,
  onClear,
}) => {
  const reduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const otherInputRef = useRef<HTMLInputElement | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isTypingOther, setIsTypingOther] = useState(false);
  const [otherDraft, setOtherDraft] = useState('');
  const [openUpward, setOpenUpward] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches,
  );

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setSearchTerm('');
      setIsTypingOther(false);
      setOtherDraft('');
      return;
    }

    if (containerRef.current && typeof window !== 'undefined') {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 340 && rect.top > spaceBelow);
    }

    if (searchable && !isMobile) {
      const timer = window.setTimeout(
        () => searchInputRef.current?.focus({ preventScroll: true }),
        50,
      );
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, searchable, isMobile]);

  useEffect(() => {
    if (!isTypingOther) return;
    const timer = window.setTimeout(
      () => otherInputRef.current?.focus({ preventScroll: true }),
      40,
    );
    return () => window.clearTimeout(timer);
  }, [isTypingOther]);

  const commitOtherValue = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || !onSaveOther) return false;
    onSaveOther(trimmed);
    soundEffects.playSuccessChime();
    setIsTypingOther(false);
    setOtherDraft('');
    setIsOpen(false);
    triggerRef.current?.focus();
    return true;
  };

  useEffect(() => {
    if (!isOpen || isMobile) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (isTypingOther && otherDraft.trim() && onSaveOther) {
          onSaveOther(otherDraft.trim());
        }
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isTypingOther) {
          setIsTypingOther(false);
          setOtherDraft('');
        } else {
          setIsOpen(false);
          triggerRef.current?.focus();
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isMobile, isTypingOther, otherDraft, onSaveOther]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value.toLowerCase() === value.toLowerCase()) ?? null,
    [options, value],
  );

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredOptions = useMemo(() => {
    if (!searchable || !normalizedSearch) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(normalizedSearch));
  }, [options, searchable, normalizedSearch]);

  const hasExactMatch = useMemo(
    () =>
      Boolean(normalizedSearch) &&
      options.some((opt) => opt.label.toLowerCase() === normalizedSearch),
    [options, normalizedSearch],
  );

  const handlePickOption = (optValue: string) => {
    onSelect(optValue);
    soundEffects.playSuccessChime();
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const optionsContent = (
    <>
      {searchable && (
        <div className="border-b border-white/[0.07] bg-black/20 p-2.5">
          <div className="relative">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#778579]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
              />
            </svg>
            <input
              ref={searchInputRef}
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  if (filteredOptions.length === 1) {
                    handlePickOption(filteredOptions[0].value);
                  } else if (allowOther && searchTerm.trim() && !hasExactMatch) {
                    commitOtherValue(searchTerm);
                  }
                }
              }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full rounded-xl border border-white/[0.09] bg-[#080c09] py-2 pl-9 pr-3 text-[12px] text-[#f1f5ef] outline-none transition-colors placeholder:text-[#69766b] focus:border-lime-300/45 focus:ring-2 focus:ring-lime-300/10"
            />
          </div>
        </div>
      )}

      <div className="md:max-h-[min(280px,42vh)] md:overflow-y-auto overscroll-contain">
        {filteredOptions.map((opt) => {
          const isSelected = value.toLowerCase() === opt.value.toLowerCase();
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => handlePickOption(opt.value)}
              className={`builder-option flex w-full min-w-0 items-center gap-3 border-b border-white/[0.055] px-3 py-2.5 text-left last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime-400/70 cursor-pointer ${
                isSelected ? 'bg-lime-400/[0.10]' : 'hover:bg-white/[0.045]'
              }`}
            >
              <OptionAvatar
                label={opt.label}
                imageUrl={opt.imageUrl}
                fallbackImageUrl={opt.fallbackImageUrl}
                icon={opt.icon}
                imageFit={opt.imageFit}
              />
              <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-[#f0f5ef] sm:text-[13px]">
                {opt.label}
              </span>
              {isSelected ? (
                <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-medium text-lime-300">
                  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                  </svg>
                  Elegido
                </span>
              ) : (
                <span className="shrink-0 text-[10px] text-[#768277]">Elegir</span>
              )}
            </button>
          );
        })}

        {allowOther && normalizedSearch && !hasExactMatch && (
          <button
            type="button"
            onClick={() => commitOtherValue(searchTerm)}
            className="builder-option flex w-full min-w-0 items-center gap-3 border-t border-lime-300/15 bg-lime-300/[0.06] px-3 py-2.5 text-left hover:bg-lime-300/[0.12] cursor-pointer"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-lime-300/30 bg-lime-300/10 text-lime-300">
              <Plus size={15} />
            </div>
            <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-lime-200">
              Guardar y usar “{searchTerm.trim()}”
            </span>
          </button>
        )}

        {filteredOptions.length === 0 && (!allowOther || !normalizedSearch) && (
          <div className="px-4 py-6 text-center text-[12px] text-[#89958a]">
            Sin opciones disponibles
          </div>
        )}
      </div>

      {/* Opción "Otros" con morph animado a input ahí mismo */}
      {allowOther && (
        <div className="border-t border-white/[0.08] bg-black/30 p-2">
          <AnimatePresence mode="wait" initial={false}>
            {!isTypingOther ? (
              <motion.button
                key="other-trigger"
                type="button"
                initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                onClick={() => {
                  soundEffects.playClick();
                  setIsTypingOther(true);
                  setOtherDraft('');
                }}
                className="flex w-full items-center gap-2.5 rounded-xl border border-white/[0.09] bg-white/[0.035] px-3 py-2 text-left text-[12px] font-medium text-lime-200 transition-colors hover:border-lime-300/30 hover:bg-lime-300/[0.08] cursor-pointer"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-lime-300/25 bg-lime-300/10 text-lime-300">
                  <Plus size={14} />
                </span>
                <span className="truncate">{otherLabel}</span>
              </motion.button>
            ) : (
              <motion.div
                key="other-input"
                initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 2 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -2 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 460, damping: 28, mass: 0.7 }
                }
                className="flex items-center gap-1.5 rounded-xl border border-lime-300/50 bg-[#0c110d] px-2.5 py-1.5 shadow-[0_0_0_2px_rgba(190,242,100,0.12)]"
              >
                <input
                  ref={otherInputRef}
                  type="text"
                  value={otherDraft}
                  onChange={(e) => setOtherDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitOtherValue(otherDraft);
                    } else if (e.key === 'Escape') {
                      e.stopPropagation();
                      setIsTypingOther(false);
                      setOtherDraft('');
                    }
                  }}
                  onBlur={() => {
                    if (otherDraft.trim()) {
                      commitOtherValue(otherDraft);
                    }
                  }}
                  placeholder={otherPlaceholder}
                  aria-label={otherLabel}
                  className="min-w-0 flex-1 bg-transparent px-1 py-1 text-[12px] text-[#f1f5ef] placeholder:text-[#6f7c70] focus:outline-none"
                />
                {otherDraft.trim().length > 0 && (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      commitOtherValue(otherDraft);
                    }}
                    title="Guardar y seleccionar"
                    aria-label="Guardar y seleccionar"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#c5e964] text-[#17200b] transition-transform hover:scale-105 cursor-pointer"
                  >
                    <Check size={14} strokeWidth={2.8} />
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </>
  );

  return (
    <div ref={containerRef} className={`relative min-w-0 ${isOpen ? 'z-40' : 'z-10'}`}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <label className="block text-xs text-[#b4b4b4]">{label}</label>
        {savedHint && (
          <span className="text-[10px] font-mono text-lime-300">✓ {savedHint}</span>
        )}
      </div>

      <div
        className={`builder-card overflow-hidden rounded-2xl border bg-black/40 transition-colors ${
          hasError
            ? 'border-red-400/75 ring-1 ring-red-400/25'
            : isOpen
              ? 'border-lime-300/55 shadow-[0_0_0_1px_rgba(190,242,100,0.12),0_14px_34px_rgba(0,0,0,0.28)]'
              : selectedOption
                ? 'border-lime-300/25 hover:border-lime-300/45'
                : 'border-white/[0.09] hover:border-white/20'
        }`}
      >
        <div className="flex min-w-0 items-stretch">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => {
              soundEffects.playClick();
              setIsOpen((prev) => !prev);
            }}
            aria-expanded={isOpen}
            aria-label={label}
            className="flex min-h-[52px] min-w-0 flex-1 items-center justify-between gap-2.5 px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime-300/70 cursor-pointer"
          >
            {selectedOption ? (
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <OptionAvatar
                  label={selectedOption.label}
                  imageUrl={selectedOption.imageUrl}
                  fallbackImageUrl={selectedOption.fallbackImageUrl}
                  icon={selectedOption.icon}
                  imageFit={selectedOption.imageFit}
                />
                <span className="truncate text-[12px] font-medium text-[#f1f5ef] sm:text-[13px]">
                  {selectedOption.label}
                </span>
              </div>
            ) : (
              <span className="truncate text-[12px] text-[#9aa69a]">{placeholder}</span>
            )}

            <svg
              className={`h-4 w-4 shrink-0 text-lime-300/90 transition-transform duration-300 ${
                isOpen ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {allowClear && selectedOption && onClear && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                soundEffects.playClick();
                onClear();
              }}
              title="Limpiar selección"
              aria-label="Limpiar selección"
              className="my-2 mr-1.5 flex w-8 shrink-0 items-center justify-center rounded-xl border border-transparent text-[#7f8c80] transition-colors hover:border-red-400/20 hover:bg-red-400/10 hover:text-red-300 cursor-pointer"
            >
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {isOpen && !isMobile && (
        <div
          style={openUpward ? { transformOrigin: 'bottom center' } : undefined}
          className={`builder-rise absolute left-0 right-0 z-50 ${
            openUpward ? 'bottom-full mb-2' : 'top-full mt-2'
          } overflow-hidden rounded-2xl border border-lime-300/25 bg-[#1b1b1b]/[0.99] shadow-[0_24px_60px_rgba(0,0,0,0.82)] backdrop-blur-2xl`}
        >
          {optionsContent}
        </div>
      )}

      {isMobile && (
        <MobileBottomSheet
          isOpen={isOpen}
          onClose={() => {
            if (isTypingOther && otherDraft.trim() && onSaveOther) {
              onSaveOther(otherDraft.trim());
            }
            setIsOpen(false);
            triggerRef.current?.focus();
          }}
          title={label.replace(/\s*\*\s*$/, '')}
          subtitle={sheetSubtitle ?? `${options.length} opciones`}
          stepNumber={1}
          isRequired
          dialogId={sheetId}
        >
          {() => optionsContent}
        </MobileBottomSheet>
      )}
    </div>
  );
};
