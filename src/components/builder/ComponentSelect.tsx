import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BuildConfiguration,
  ComponentCategory,
  ComponentItem,
} from '../../types/pcBuilder';
import { CATEGORY_INFO } from '../../data/componentsData';
import {
  checkComponentCompatibility,
  diagnoseZeroCompatibleOptions,
  filterViableComponentsForStep,
} from '../../utils/compatibilityEngine';
import { soundEffects } from '../../utils/soundEffects';
import { MobileBottomSheet } from './MobileBottomSheet';

interface ComponentSelectProps {
  category: ComponentCategory;
  stepNumber: number;
  selectedItem: ComponentItem | null;
  items: ComponentItem[];
  viableCatalog: ComponentItem[];
  build: BuildConfiguration;
  isOpen: boolean;
  isRequired?: boolean;
  onToggle: () => void;
  onClose: () => void;
  onSelect: (component: ComponentItem) => void;
  onRemove: () => void;
  onJumpToCategory?: (category: ComponentCategory) => void;
}

const RECOMMENDED_LIMIT = 4;

const getQuickSpecs = (item: ComponentItem): string[] => {
  const specs: string[] = [];
  if (item.specs.socket) specs.push(item.specs.socket);
  if (item.specs.ramType) specs.push(item.specs.ramType);
  if (item.specs.vramGB) specs.push(`${item.specs.vramGB}GB VRAM`);
  if (item.specs.tdpWatts) specs.push(`${item.specs.tdpWatts}W TDP`);
  if (item.specs.wattage) specs.push(`${item.specs.wattage}W`);
  if (item.specs.formFactor) specs.push(item.specs.formFactor);
  return specs.slice(0, 3);
};

export const ComponentSelect: React.FC<ComponentSelectProps> = ({
  category,
  stepNumber,
  selectedItem,
  items,
  viableCatalog,
  build,
  isOpen,
  isRequired = true,
  onToggle,
  onClose,
  onSelect,
  onRemove,
  onJumpToCategory,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const handleChange = (event: MediaQueryListEvent) => {
      setIsMobileViewport(event.matches);
    };
    setIsMobileViewport(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const info = CATEGORY_INFO[category];

  // Opción B: pre-filtro + lookahead en cada paso para evitar callejones sin salida
  const compatibleItems = useMemo(
    () => filterViableComponentsForStep(category, viableCatalog, build),
    [category, viableCatalog, build],
  );
  const compatibleCount = compatibleItems.length;

  const zeroDiagnosis = useMemo(
    () =>
      compatibleCount === 0
        ? diagnoseZeroCompatibleOptions(category, items, build, viableCatalog)
        : null,
    [compatibleCount, category, items, build, viableCatalog],
  );

  useEffect(() => {
    if (!isOpen) {
      setSearchTerm('');
      setShowAll(false);
      return;
    }

    if (containerRef.current && typeof window !== 'undefined') {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < 360 && rect.top > spaceBelow);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || isMobileViewport) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isMobileViewport, onClose]);

  const { recommended, remaining } = useMemo(() => {
    const sorted = [...compatibleItems].sort((a, b) => {
      const aHasBadge = a.badge ? 1 : 0;
      const bHasBadge = b.badge ? 1 : 0;
      if (aHasBadge !== bHasBadge) return bHasBadge - aHasBadge;
      return a.priceUSD - b.priceUSD;
    });

    return {
      recommended: sorted.slice(0, RECOMMENDED_LIMIT),
      remaining: sorted.slice(RECOMMENDED_LIMIT),
    };
  }, [compatibleItems]);

  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredSearchItems = useMemo(() => {
    if (!normalizedSearch) return [];

    return [...compatibleItems]
      .filter((comp) =>
        [comp.name, comp.brand, comp.description].some((value) =>
          value.toLowerCase().includes(normalizedSearch),
        ),
      )
      .sort((a, b) => a.priceUSD - b.priceUSD);
  }, [compatibleItems, normalizedSearch]);

  const selectedCheck = selectedItem
    ? checkComponentCompatibility(selectedItem, build)
    : null;

  const renderOptionRow = (comp: ComponentItem, isRecommendedTag = false) => {
    const isInstalled = selectedItem?.id === comp.id;
    const specs = getQuickSpecs(comp);

    return (
      <button
        key={comp.id}
        type="button"
        onClick={() => {
          onSelect(comp);
          soundEffects.playSuccessChime();
          onClose();
        }}
        className={`builder-option flex w-full min-w-0 items-center gap-3 border-b border-white/[0.055] px-3 py-3 text-left last:border-b-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime-400/70 sm:px-3.5 ${
          isInstalled ? 'bg-lime-400/[0.10]' : 'hover:bg-white/[0.045]'
        }`}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#090d0b] sm:h-11 sm:w-11">
          {comp.stillImage ? (
            <img
              src={comp.stillImage}
              alt=""
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <span className="px-1 text-center font-mono text-[9px] uppercase leading-tight text-[#89958a]">
              {comp.brand.slice(0, 6)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <span className="font-mono text-[9px] uppercase tracking-[0.13em] text-lime-300 sm:text-[10px]">
              {comp.brand}
            </span>
            {isRecommendedTag && (
              <span className="rounded-md border border-lime-400/20 bg-lime-400/10 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wide text-lime-200">
                Recomendado
              </span>
            )}
            {comp.badge && !isRecommendedTag && (
              <span className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[8px] text-[#c6d0c5]">
                {comp.badge}
              </span>
            )}
          </div>

          <p className="mt-0.5 truncate text-[12px] font-medium leading-snug text-[#f0f5ef] sm:text-[13px]">
            {comp.name}
          </p>

          {specs.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {specs.map((spec) => (
                <span
                  key={spec}
                  className="rounded-md border border-white/[0.055] bg-black/25 px-1.5 py-0.5 font-mono text-[9px] text-[#9aa69a]"
                >
                  {spec}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="shrink-0 pl-1 text-right">
          <span className="block whitespace-nowrap font-mono text-[13px] font-semibold tabular-nums text-[#f1f5ef] sm:text-sm">
            ${comp.priceUSD}
          </span>
          {isInstalled ? (
            <span className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-medium text-lime-300">
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
              </svg>
              Elegido
            </span>
          ) : (
            <span className="mt-0.5 block text-[9px] text-[#768277]">Elegir</span>
          )}
        </div>
      </button>
    );
  };

  const isSelectedIncompatible = selectedCheck?.isCompatible === false;
  const hasZeroCompatible = compatibleCount === 0;

  return (
    <div
      ref={containerRef}
      id={`builder-select-${category}`}
      className={`relative min-w-0 ${isOpen ? 'z-40' : 'z-0'}`}
    >
      <div className="mb-2 flex min-w-0 items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border font-mono text-[10px] font-semibold transition-colors duration-200 ${
              selectedItem
                ? isSelectedIncompatible
                  ? 'border-red-400/30 bg-red-400/10 text-red-300'
                  : 'border-lime-300/30 bg-lime-300 text-[#10180b]'
                : hasZeroCompatible
                  ? 'border-amber-300/35 bg-amber-300/10 text-amber-200'
                  : 'border-white/10 bg-white/[0.045] text-[#a6b2a6]'
            }`}
          >
            {selectedItem && !isSelectedIncompatible ? (
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              stepNumber
            )}
          </span>
          <span className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-[#d5ded4] sm:text-[11px]">
            {info.name}
          </span>
          {isRequired ? (
            <span
              aria-label="Obligatorio"
              title="Obligatorio"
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

        <span
          className={`shrink-0 font-mono text-[9px] tabular-nums sm:text-[10px] ${
            hasZeroCompatible ? 'text-amber-300' : 'text-[#778579]'
          }`}
        >
          {compatibleCount} {compatibleCount === 1 ? 'disponible' : 'disponibles'}
        </span>
      </div>

      <div
        className={`builder-card overflow-hidden rounded-2xl border bg-[#111713]/90 ${
          isOpen
            ? hasZeroCompatible
              ? 'border-amber-300/55 shadow-[0_0_0_1px_rgba(252,211,77,0.14),0_14px_34px_rgba(0,0,0,0.28)]'
              : 'border-lime-300/55 shadow-[0_0_0_1px_rgba(190,242,100,0.12),0_14px_34px_rgba(0,0,0,0.28)]'
            : selectedItem
              ? isSelectedIncompatible
                ? 'border-red-400/30 hover:border-red-400/50'
                : 'border-lime-300/25 hover:border-lime-300/45'
              : hasZeroCompatible
                ? 'border-amber-300/30 hover:border-amber-300/50'
                : 'border-white/[0.09] hover:border-white/20'
        }`}
      >
        <div className="flex min-w-0 items-stretch">
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              onToggle();
            }}
            aria-expanded={isOpen}
            aria-controls={`builder-options-${category}`}
            aria-label={`${isOpen ? 'Cerrar' : 'Seleccionar'} ${info.shortName}`}
            className="flex min-h-[76px] min-w-0 flex-1 items-center justify-between gap-3 px-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime-300/70 sm:px-3.5"
          >
            {selectedItem ? (
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#090d0b] sm:h-11 sm:w-11">
                  {selectedItem.stillImage ? (
                    <img src={selectedItem.stillImage} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-mono text-[9px] uppercase text-[#89958a]">
                      {selectedItem.brand.slice(0, 5)}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate font-mono text-[9px] uppercase tracking-[0.12em] text-lime-300 sm:text-[10px]">
                      {selectedItem.brand}
                    </span>
                    {isSelectedIncompatible && (
                      <span className="shrink-0 rounded bg-red-400/10 px-1 py-0.5 text-[8px] font-medium text-red-300">
                        Incompatible
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[12px] font-medium text-[#f1f5ef] sm:text-[13px]">
                    {selectedItem.name}
                  </p>
                </div>
                <span className="shrink-0 whitespace-nowrap font-mono text-[12px] font-semibold tabular-nums text-lime-200 sm:text-sm">
                  ${selectedItem.priceUSD}
                </span>
              </div>
            ) : hasZeroCompatible && zeroDiagnosis ? (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-amber-200">
                  Sin {info.shortName.toLowerCase()} compatible
                </p>
                <p className="mt-1 truncate text-[10px] leading-relaxed text-amber-300/80 sm:text-[11px]">
                  {zeroDiagnosis.shortHint}
                </p>
              </div>
            ) : (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-[#dce5db] transition-colors">
                  Seleccionar {info.shortName}
                </p>
                <p className="mt-1 truncate text-[10px] leading-relaxed text-[#788579] sm:text-[11px]">
                  {info.description}
                </p>
              </div>
            )}

            <svg
              className={`h-4 w-4 shrink-0 ${
                hasZeroCompatible && !selectedItem ? 'text-amber-300/90' : 'text-lime-300/90'
              } transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {selectedItem && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onRemove();
                soundEffects.playClick();
              }}
              title={`Quitar ${info.shortName}`}
              aria-label={`Quitar ${info.shortName}`}
              className="my-3 mr-2 flex w-9 shrink-0 items-center justify-center rounded-xl border border-transparent text-[#7f8c80] transition-colors hover:border-red-400/20 hover:bg-red-400/10 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300/60"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {isMobileViewport ? (
        <MobileBottomSheet
          isOpen={isOpen}
          onClose={onClose}
          title={info.name}
          subtitle={`${compatibleCount} ${compatibleCount === 1 ? 'disponible' : 'disponibles'}`}
          stepNumber={stepNumber}
          isRequired={isRequired}
          accentWarning={hasZeroCompatible}
          dialogId={`builder-options-${category}`}
        >
          {({ expandToFull }) =>
            hasZeroCompatible && zeroDiagnosis ? (
              <div className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-300/10 text-amber-200">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-amber-200 sm:text-[13px]">
                      0 opciones compatibles en este paso
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#b7c2b6]">
                      {zeroDiagnosis.explanation}
                    </p>

                    {zeroDiagnosis.conflictingCategories.length > 0 && (
                      <div className="mt-3.5 flex flex-wrap gap-2">
                        {zeroDiagnosis.conflictingCategories.map((conflictCat) => (
                          <button
                            key={conflictCat}
                            type="button"
                            onClick={() => {
                              soundEffects.playClick();
                              onClose();
                              onJumpToCategory?.(conflictCat);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/30 bg-amber-300/10 px-3 py-1.5 text-[11px] font-semibold text-amber-100 transition-colors hover:border-amber-300/50 hover:bg-amber-300/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
                          >
                            <span>Cambiar {CATEGORY_INFO[conflictCat].shortName}</span>
                            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
                            </svg>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="sticky top-0 z-20 shrink-0 border-b border-white/[0.07] bg-[#0d120f]/95 p-3 backdrop-blur-xl">
                  <div className="relative">
                    <svg
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#778579]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
                    </svg>
                    <input
                      type="search"
                      value={searchTerm}
                      onFocus={expandToFull}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder={`Buscar ${info.shortName.toLowerCase()} compatible...`}
                      aria-label={`Buscar ${info.shortName}`}
                      className="w-full rounded-xl border border-white/[0.09] bg-[#080c09] py-2.5 pl-9 pr-3 text-[13px] text-[#f1f5ef] outline-none transition-colors placeholder:text-[#69766b] focus:border-lime-300/45 focus:ring-2 focus:ring-lime-300/10"
                    />
                  </div>
                </div>

                <div>
                  {normalizedSearch ? (
                    filteredSearchItems.length > 0 ? (
                      <div>
                        <div className="border-b border-white/[0.055] bg-white/[0.025] px-3.5 py-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[#8e9b8f]">
                          {filteredSearchItems.length} {filteredSearchItems.length === 1 ? 'resultado' : 'resultados'}
                        </div>
                        {filteredSearchItems.map((comp) => renderOptionRow(comp))}
                      </div>
                    ) : (
                      <div className="px-4 py-9 text-center">
                        <p className="text-[12px] font-medium text-[#c1ccc0]">Sin resultados compatibles</p>
                        <p className="mt-1 text-[11px] text-[#758176]">
                          No encontramos coincidencias compatibles para “{searchTerm}”.
                        </p>
                      </div>
                    )
                  ) : (
                    <>
                      {recommended.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between border-b border-lime-300/10 bg-lime-300/[0.055] px-3.5 py-2">
                            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-lime-200">
                              Recomendados para tu ensamble
                            </span>
                            <span className="font-mono text-[9px] text-[#91a08f]">
                              {recommended.length} {recommended.length === 1 ? 'opción' : 'opciones'}
                            </span>
                          </div>
                          {recommended.map((comp) => renderOptionRow(comp, true))}
                        </div>
                      )}

                      {remaining.length > 0 && !showAll && (
                        <div className="border-t border-white/[0.07] p-3">
                          <button
                            type="button"
                            onClick={() => {
                              soundEffects.playClick();
                              setShowAll(true);
                              expandToFull();
                            }}
                            className="w-full rounded-xl border border-white/[0.09] bg-white/[0.035] px-3 py-3 text-[12px] font-medium text-[#cbd5c9] transition-all hover:border-lime-300/25 hover:bg-lime-300/[0.07] hover:text-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300/60"
                          >
                            Ver todos ({compatibleCount})
                          </button>
                        </div>
                      )}

                      {remaining.length > 0 && showAll && (
                        <div>
                          <div className="flex items-center justify-between border-y border-white/[0.07] bg-[#111713]/90 px-3.5 py-2">
                            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#a7b3a6]">
                              Más componentes · {remaining.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                soundEffects.playClick();
                                setShowAll(false);
                              }}
                              className="rounded-md px-2 py-1 text-[10px] text-lime-300 transition-colors hover:bg-lime-300/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300/60"
                            >
                              Mostrar menos
                            </button>
                          </div>
                          {remaining.map((comp) => renderOptionRow(comp))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </>
            )
          }
        </MobileBottomSheet>
      ) : (
        isOpen && (
          <div
            id={`builder-options-${category}`}
            style={openUpward ? { transformOrigin: 'bottom center' } : undefined}
            className={`builder-rise absolute left-0 right-0 z-50 ${
              openUpward ? 'bottom-full mb-2' : 'top-full mt-2'
            } overflow-hidden rounded-2xl border ${
              hasZeroCompatible ? 'border-amber-300/30' : 'border-lime-300/25'
            } bg-[#0d120f]/[0.99] shadow-[0_24px_60px_rgba(0,0,0,0.82)] backdrop-blur-2xl`}
          >
            {hasZeroCompatible && zeroDiagnosis ? (
              <div className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-300/10 text-amber-200">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-amber-200 sm:text-[13px]">
                      0 opciones compatibles en este paso
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#b7c2b6]">
                      {zeroDiagnosis.explanation}
                    </p>

                    {zeroDiagnosis.conflictingCategories.length > 0 && (
                      <div className="mt-3.5 flex flex-wrap gap-2">
                        {zeroDiagnosis.conflictingCategories.map((conflictCat) => (
                          <button
                            key={conflictCat}
                            type="button"
                            onClick={() => {
                              soundEffects.playClick();
                              onClose();
                              onJumpToCategory?.(conflictCat);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/30 bg-amber-300/10 px-3 py-1.5 text-[11px] font-semibold text-amber-100 transition-colors hover:border-amber-300/50 hover:bg-amber-300/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60"
                          >
                            <span>Cambiar {CATEGORY_INFO[conflictCat].shortName}</span>
                            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M9 5l7 7-7 7" />
                            </svg>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="border-b border-white/[0.07] bg-black/20 p-2.5 sm:p-3">
                  <div className="relative">
                    <svg
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#778579]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
                    </svg>
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      placeholder={`Buscar ${info.shortName.toLowerCase()} compatible...`}
                      aria-label={`Buscar ${info.shortName}`}
                      className="w-full rounded-xl border border-white/[0.09] bg-[#080c09] py-2.5 pl-9 pr-3 text-[12px] text-[#f1f5ef] outline-none transition-colors placeholder:text-[#69766b] focus:border-lime-300/45 focus:ring-2 focus:ring-lime-300/10"
                    />
                  </div>
                </div>

                <div className="max-h-[min(390px,55vh)] overflow-y-auto overscroll-contain">
                  {normalizedSearch ? (
                    filteredSearchItems.length > 0 ? (
                      <div>
                        <div className="border-b border-white/[0.055] bg-white/[0.025] px-3.5 py-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[#8e9b8f]">
                          {filteredSearchItems.length} {filteredSearchItems.length === 1 ? 'resultado' : 'resultados'}
                        </div>
                        {filteredSearchItems.map((comp) => renderOptionRow(comp))}
                      </div>
                    ) : (
                      <div className="px-4 py-9 text-center">
                        <p className="text-[12px] font-medium text-[#c1ccc0]">Sin resultados compatibles</p>
                        <p className="mt-1 text-[11px] text-[#758176]">
                          No encontramos coincidencias compatibles para “{searchTerm}”.
                        </p>
                      </div>
                    )
                  ) : (
                    <>
                      {recommended.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between border-b border-lime-300/10 bg-lime-300/[0.055] px-3.5 py-2">
                            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-lime-200">
                              Recomendados para tu ensamble
                            </span>
                            <span className="font-mono text-[9px] text-[#91a08f]">
                              {recommended.length} {recommended.length === 1 ? 'opción' : 'opciones'}
                            </span>
                          </div>
                          {recommended.map((comp) => renderOptionRow(comp, true))}
                        </div>
                      )}

                      {remaining.length > 0 && !showAll && (
                        <div className="border-t border-white/[0.07] p-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              soundEffects.playClick();
                              setShowAll(true);
                            }}
                            className="w-full rounded-xl border border-white/[0.09] bg-white/[0.035] px-3 py-2.5 text-[11px] font-medium text-[#cbd5c9] transition-all hover:border-lime-300/25 hover:bg-lime-300/[0.07] hover:text-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300/60"
                          >
                            Ver todos ({compatibleCount})
                          </button>
                        </div>
                      )}

                      {remaining.length > 0 && showAll && (
                        <div>
                          <div className="sticky top-0 z-10 flex items-center justify-between border-y border-white/[0.07] bg-[#111713]/90 px-3.5 py-2 backdrop-blur-xl">
                            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#a7b3a6]">
                              Más componentes · {remaining.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                soundEffects.playClick();
                                setShowAll(false);
                              }}
                              className="rounded-md px-2 py-1 text-[10px] text-lime-300 transition-colors hover:bg-lime-300/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300/60"
                            >
                              Mostrar menos
                            </button>
                          </div>
                          {remaining.map((comp) => renderOptionRow(comp))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )
      )}
    </div>
  );
};
