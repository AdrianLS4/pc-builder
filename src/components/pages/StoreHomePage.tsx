import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Search } from 'lucide-react';
import type { ActivePage } from '../../types/pcBuilder';
import {
  STORE_CATEGORY_LABELS,
  StoreCategoryKey,
  StoreProduct,
} from '../../services/storeCatalogApi';
import { soundEffects } from '../../utils/soundEffects';

interface StoreHomePageProps {
  products: StoreProduct[];
  onOpenProduct: (product: StoreProduct) => void;
  onNavigate: (page: ActivePage) => void;
}

const CATEGORY_ORDER: StoreCategoryKey[] = [
  'PERIPHERAL',
  'GPU',
  'CPU',
  'MOTHERBOARD',
  'RAM',
  'STORAGE',
  'CASE',
  'PSU',
  'COOLER',
];

const HERO_FALLBACK_IMAGES = [
  '/hardware/case_home/case-panoramic.jpeg',
  '/hardware/case_home/case-lime.jpeg',
  '/hardware/case_home/case-mesh.jpeg',
];

function formatPrice(usd: number): string {
  return `$${Number(usd.toFixed(2)).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

export const StoreHomePage: React.FC<StoreHomePageProps> = ({
  products,
  onOpenProduct,
  onNavigate,
}) => {
  const reduceMotion = useReducedMotion();
  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | StoreCategoryKey>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Slides del Hero: prioriza periféricos y productos con imagen real
  const heroSlides = useMemo(() => {
    const withImage = products.filter((p) => Boolean(p.imageUrl));
    const peripherals = withImage.filter((p) => p.category === 'PERIPHERAL');
    const flagships = [...withImage]
      .filter((p) => p.category !== 'PERIPHERAL')
      .sort((a, b) => b.priceUsd - a.priceUsd);

    const picked = [...peripherals, ...flagships].slice(0, 3);
    if (picked.length > 0) return picked;
    return products.slice(0, 3);
  }, [products]);

  // 3 Productos destacados estilo Edifier (sin repetir el slide 0 si hay suficientes)
  const featuredProducts = useMemo(() => {
    const withImage = products.filter((p) => Boolean(p.imageUrl));
    const pool = withImage.length >= 3 ? withImage : products;
    const heroFirstId = heroSlides[0]?.id;
    const withoutHeroFirst = pool.filter((p) => p.id !== heroFirstId);
    const ordered = [
      ...withoutHeroFirst.filter((p) => p.category === 'PERIPHERAL'),
      ...withoutHeroFirst
        .filter((p) => p.category !== 'PERIPHERAL')
        .sort((a, b) => b.priceUsd - a.priceUsd),
    ];
    return (ordered.length >= 3 ? ordered : pool).slice(0, 3);
  }, [products, heroSlides]);

  useEffect(() => {
    if (heroSlides.length <= 1 || reduceMotion) return;
    const timer = window.setInterval(() => {
      setHeroIndex((curr) => (curr + 1) % heroSlides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [heroSlides.length, reduceMotion]);

  const activeSlide = heroSlides[heroIndex % Math.max(heroSlides.length, 1)] ?? null;

  const availableCategories = useMemo(() => {
    const present = new Set(products.map((p) => p.category));
    return CATEGORY_ORDER.filter((cat) => present.has(cat));
  }, [products]);

  const filteredCatalog = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'ALL' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchTerm]);

  return (
    <article className="w-full bg-white text-[#111111]">
      {/* 1. HERO FULL-BLEED ESTILO EDIFIER — TEXTO FLOTANTE, CERO CAJAS */}
      <section
        aria-label="Producto destacado"
        className="relative w-full h-[82svh] min-h-[540px] max-h-[760px] overflow-hidden bg-[#0e110d]"
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={activeSlide?.id ?? `fallback-${heroIndex}`}
            src={
              activeSlide?.imageUrl ??
              HERO_FALLBACK_IMAGES[heroIndex % HERO_FALLBACK_IMAGES.length]
            }
            alt={activeSlide?.name ?? 'Mundo IRE Hardware'}
            initial={reduceMotion ? false : { opacity: 0.25, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0.2 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        </AnimatePresence>

        {/* Degradado sutil superior (para el Navbar) + izquierdo (para texto flotante legible) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(14,17,13,0.78) 0%, rgba(14,17,13,0.18) 28%, rgba(14,17,13,0.32) 100%), linear-gradient(90deg, rgba(11,14,10,0.82) 0%, rgba(11,14,10,0.42) 48%, rgba(11,14,10,0.08) 100%)',
          }}
        />

        <div className="relative z-10 mx-auto flex h-full max-w-[1180px] flex-col justify-center px-6 pt-24 sm:px-10">
          {activeSlide ? (
            <motion.div
              key={activeSlide.id}
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-xl"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#c5e964]">
                {activeSlide.brand} · {activeSlide.categoryLabel}
              </p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white leading-[1.06] sm:text-5xl lg:text-6xl">
                {activeSlide.name}
              </h1>
              <p className="mt-4 max-w-md text-sm text-white/80 leading-relaxed sm:text-base">
                {activeSlide.highlights
                  ? activeSlide.highlights.slice(0, 110)
                  : `Disponible ahora en Mundo IRE por ${formatPrice(activeSlide.priceUsd)} USD.`}
              </p>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  onOpenProduct(activeSlide);
                }}
                className="mt-7 inline-flex items-center rounded-full border border-white/55 bg-white/10 px-7 py-2.5 text-sm font-medium text-white backdrop-blur-md transition-all hover:border-[#c5e964] hover:bg-[#c5e964] hover:text-[#17200b] cursor-pointer"
              >
                Más información
              </button>
            </motion.div>
          ) : (
            <div className="max-w-xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#c5e964]">
                MUNDO IRE
              </p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-6xl">
                Hardware y Periféricos de Alto Nivel
              </h1>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  onNavigate('builder');
                }}
                className="mt-7 inline-flex items-center rounded-full border border-white/55 bg-white/10 px-7 py-2.5 text-sm font-medium text-white backdrop-blur-md transition-all hover:border-[#c5e964] hover:bg-[#c5e964] hover:text-[#17200b] cursor-pointer"
              >
                Armar mi PC
              </button>
            </div>
          )}
        </div>

        {/* Paginador minimalista estilo Edifier (pill activo + puntos) */}
        {heroSlides.length > 1 && (
          <div
            role="tablist"
            aria-label="Diapositivas destacadas"
            className="absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2.5"
          >
            {heroSlides.map((slide, idx) => {
              const active = idx === heroIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Ver ${slide.name}`}
                  onClick={() => setHeroIndex(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    active
                      ? 'w-8 bg-[#c5e964]'
                      : 'w-2 bg-white/45 hover:bg-white/80'
                  }`}
                />
              );
            })}
          </div>
        )}
      </section>

      {/* 2. PRODUCTOS DESTACADOS — GRILLA 3 COLUMNAS SIN BORDES NI CAJAS (EDIFIER) */}
      {featuredProducts.length > 0 && (
        <section className="mx-auto max-w-[1180px] px-6 py-20 sm:px-10 sm:py-24">
          <h2 className="text-center text-3xl font-semibold tracking-tight text-[#111111] sm:text-4xl">
            Productos destacados
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-sm text-[#636b61] sm:text-base">
            Selección curada para elevar tu escritorio, tu juego y tu flujo de trabajo.
          </p>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {featuredProducts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  onOpenProduct(item);
                }}
                className="group relative aspect-[4/5] w-full overflow-hidden bg-[#141714] text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c5e964]"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center font-mono text-2xl font-bold uppercase tracking-widest text-white/25">
                    {item.brand}
                  </span>
                )}

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(14,17,13,0) 40%, rgba(14,17,13,0.86) 100%)',
                  }}
                />

                <span className="absolute inset-x-6 bottom-8 flex flex-col items-center">
                  <span className="text-xl font-semibold tracking-tight text-white line-clamp-2 sm:text-2xl">
                    {item.name}
                  </span>
                  <span className="mt-1.5 text-xs text-white/75">
                    {item.brand} · {formatPrice(item.priceUsd)}
                  </span>
                  <span className="mt-4 inline-block border-b border-white/80 pb-0.5 text-xs font-medium text-white transition-colors group-hover:border-[#c5e964] group-hover:text-[#c5e964]">
                    Más información
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 3. BANNER SPOTLIGHT ANCHO COMPLETO — ARMADOR PC MUNDO IRE */}
      <section className="mx-auto max-w-[1180px] px-6 pb-20 sm:px-10 sm:pb-24">
        <div className="group relative h-[360px] w-full overflow-hidden bg-[#10130f] sm:h-[420px]">
          <img
            src="/hardware/case_home/case-panoramic.jpeg"
            alt="Armador PC Mundo IRE"
            loading="lazy"
            className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(11,14,10,0.88) 0%, rgba(11,14,10,0.48) 52%, rgba(11,14,10,0.12) 100%)',
            }}
          />

          <div className="absolute inset-0 flex flex-col justify-center px-8 sm:px-14 max-w-xl">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#c5e964]">
              ARMADOR INTERACTIVO
            </span>
            <h2 className="mt-2.5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Arma tu PC sin errores
            </h2>
            <p className="mt-2.5 text-sm text-white/80 leading-relaxed">
              Compatibilidad verificada pieza por pieza y asesoría inteligente en segundos.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  onNavigate('home');
                }}
                className="border-b border-white pb-0.5 text-sm font-medium text-white transition-colors hover:border-[#c5e964] hover:text-[#c5e964] cursor-pointer"
              >
                Explorar Armador PC
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  onNavigate('wizard');
                }}
                className="border-b border-[#c5e964]/70 pb-0.5 text-sm font-medium text-[#c5e964] transition-opacity hover:opacity-80 cursor-pointer"
              >
                Usar asistente guiado
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CATÁLOGO COMPLETO SOBRE BLANCO PURO — SIN BORDES NI CAJAS */}
      <section className="mx-auto max-w-[1180px] px-6 pb-24 sm:px-10 sm:pb-28">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-[#111111]">
              Catálogo
            </h2>
            <p className="mt-1.5 text-sm text-[#636b61]">
              Elegí un producto para ver sus fotos, detalles y disponibilidad.
            </p>
          </div>

          <label className="relative w-full md:w-72">
            <Search
              size={15}
              className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-[#7c847a]"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar producto o marca..."
              className="w-full border-b border-[#d9ded7] bg-transparent py-2 pl-6 pr-2 text-sm text-[#111111] placeholder:text-[#8c948a] focus:border-[#111111] focus:outline-none transition-colors"
            />
          </label>
        </div>

        {/* Pestañas tipográficas limpias (sin pills pesadas) */}
        <nav
          aria-label="Categorías de la tienda"
          className="mt-8 flex items-center gap-6 overflow-x-auto border-b border-[#ecefeb] pb-3"
        >
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`shrink-0 pb-2 text-sm transition-colors cursor-pointer border-b-2 -mb-[13px] ${
              selectedCategory === 'ALL'
                ? 'border-[#111111] font-semibold text-[#111111]'
                : 'border-transparent text-[#6f776d] hover:text-[#111111]'
            }`}
          >
            Todos
          </button>
          {availableCategories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 pb-2 text-sm transition-colors cursor-pointer border-b-2 -mb-[13px] ${
                  active
                    ? 'border-[#111111] font-semibold text-[#111111]'
                    : 'border-transparent text-[#6f776d] hover:text-[#111111]'
                }`}
              >
                {STORE_CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </nav>

        {filteredCatalog.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#6f776d]">
            No encontramos productos con esa búsqueda.
          </p>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {filteredCatalog.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  onOpenProduct(item);
                }}
                className="group flex flex-col text-left cursor-pointer focus-visible:outline-none"
              >
                <span className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-[#f6f7f5] p-6">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <span className="font-mono text-xs uppercase tracking-widest text-[#9aa298]">
                      {item.brand}
                    </span>
                  )}
                </span>

                <span className="mt-4 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6d766b]">
                  {item.brand}
                </span>
                <span className="mt-1 text-sm font-medium text-[#111111] leading-snug line-clamp-2 group-hover:underline">
                  {item.name}
                </span>
                <span className="mt-2 font-mono text-sm font-semibold text-[#111111]">
                  {formatPrice(item.priceUsd)}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </article>
  );
};
