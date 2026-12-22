import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
} from 'lucide-react';
import { StoreProduct } from '../../services/storeCatalogApi';
import { buildProductWhatsAppUrl } from '../../utils/whatsappShare';
import { soundEffects } from '../../utils/soundEffects';

interface ProductDetailPageProps {
  product: StoreProduct;
  allProducts: StoreProduct[];
  onBack: () => void;
  onSelectProduct: (product: StoreProduct) => void;
}

const SPEC_LABELS: Record<string, string> = {
  socket: 'Socket',
  tdpWatts: 'Consumo TDP',
  supportedRam: 'Memoria compatible',
  includesCooler: 'Incluye disipador',
  hasIntegratedGraphics: 'Gráficos integrados',
  formFactor: 'Formato',
  ramStandard: 'Tipo de memoria',
  ramSlots: 'Ranuras de memoria',
  maxRamGb: 'Memoria máxima',
  m2Slots: 'Puertos M.2',
  sataPorts: 'Puertos SATA',
  standard: 'Estándar',
  modulesCount: 'Módulos',
  capacityPerModuleGb: 'Capacidad por módulo',
  speedMhz: 'Velocidad',
  vramGb: 'Memoria de video',
  lengthMm: 'Largo físico',
  recommendedPsuWatts: 'Fuente recomendada',
  interfaceType: 'Conexión',
  capacityGb: 'Capacidad',
  wattage: 'Potencia',
  efficiencyRating: 'Certificación',
  modular: 'Cableado modular',
  supportedFormFactors: 'Placas compatibles',
  maxGpuLengthMm: 'Largo máx. gráfica',
  maxCoolerHeightMm: 'Alto máx. disipador',
  supportedSockets: 'Sockets compatibles',
  heightMm: 'Altura / Radiador',
  maxTdpCapacityWatts: 'Capacidad térmica',
  isLiquidAio: 'Refrigeración líquida',
};

const FAQ_ITEMS = [
  {
    q: '¿Cómo confirmo disponibilidad y precio actualizado?',
    a: 'Tocá "Consultar por WhatsApp" y nuestro equipo te confirma stock al instante junto con las opciones de pago disponibles (Pago Móvil, Binance y más).',
  },
  {
    q: '¿Los productos cuentan con garantía?',
    a: 'Sí, todos los componentes y periféricos de Mundo IRE son nuevos y cuentan con respaldo directo ante defectos de fábrica.',
  },
  {
    q: '¿Me ayudan a saber si es compatible con mi PC?',
    a: 'Claro. Podés escribirnos por WhatsApp con los datos de tu equipo o usar nuestro Armador PC para comprobar compatibilidad pieza por pieza.',
  },
];

function formatPrice(usd: number): string {
  return `$${Number(usd.toFixed(2)).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

function formatSpecEntry(key: string, value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (Array.isArray(value)) return value.length > 0 ? value.join(', ') : null;

  const str = String(value).trim();
  if (!str) return null;
  if (key.endsWith('Watts') || key === 'wattage') return `${str} W`;
  if (key.endsWith('Gb') || key === 'vramGb') return `${str} GB`;
  if (key.endsWith('Mm')) return `${str} mm`;
  if (key === 'speedMhz') return `${str} MHz`;
  return str.replace(/_/g, ' ');
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  allProducts,
  onBack,
  onSelectProduct,
}) => {
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    setActiveImgIdx(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  const gallery = product.gallery.length > 0 ? product.gallery : [];
  const currentImage = gallery[activeImgIdx] ?? product.imageUrl ?? null;

  const specRows = useMemo(() => {
    const entries: { label: string; value: string }[] = [];
    const seen = new Set<string>();

    const pushUnique = (label: string, value: string) => {
      const key = label.trim().toLowerCase();
      if (!key || !value.trim() || seen.has(key)) return;
      seen.add(key);
      entries.push({ label: label.trim(), value: value.trim() });
    };

    pushUnique('Marca', product.brand);
    pushUnique('Categoría', product.categoryLabel);

    // Primero la ficha detallada estilo Mercado Libre (si fue generada/cargada)
    for (const row of product.detailedSpecs) {
      pushUnique(row.label, row.value);
    }

    // Luego specs técnicas base que no estén ya repetidas
    for (const [key, rawVal] of Object.entries(product.specs)) {
      if (
        key === 'category' ||
        key === 'peripheralCategory' ||
        key === 'galleryImages' ||
        key === 'highlights' ||
        key === 'detailedSpecs'
      ) {
        continue;
      }
      const label = SPEC_LABELS[key];
      const formatted = formatSpecEntry(key, rawVal);
      if (label && formatted) {
        pushUnique(label, formatted);
      }
    }
    return entries;
  }, [product]);

  const highlightBullets = useMemo(() => {
    if (product.highlights) {
      const split = product.highlights
        .split(/\r?\n|•|·|;/)
        .map((line) => line.trim())
        .filter((line) => line.length > 2);
      if (split.length > 0) return split.slice(0, 8);
    }
    return specRows.slice(0, 6).map((row) => `${row.label}: ${row.value}`);
  }, [product.highlights, specRows]);

  const relatedProducts = useMemo(() => {
    const sameCategory = allProducts.filter(
      (p) => p.id !== product.id && p.category === product.category,
    );
    const others = allProducts.filter(
      (p) => p.id !== product.id && p.category !== product.category,
    );
    return [...sameCategory, ...others].slice(0, 4);
  }, [allProducts, product]);

  const whatsappUrl = buildProductWhatsAppUrl({
    productName: product.name,
    brand: product.brand,
    priceUsd: product.priceUsd,
    categoryLabel: product.categoryLabel,
    productUrl: typeof window !== 'undefined' ? window.location.href : undefined,
  });

  const handlePrevImg = () => {
    if (gallery.length <= 1) return;
    setActiveImgIdx((curr) => (curr - 1 + gallery.length) % gallery.length);
  };

  const handleNextImg = () => {
    if (gallery.length <= 1) return;
    setActiveImgIdx((curr) => (curr + 1) % gallery.length);
  };

  return (
    <article className="w-full bg-white text-[#111111]">
      {/* 1. TOP FOLD 2 COLUMNAS ESTILO EDIFIER — PURE WHITE */}
      <section className="mx-auto max-w-[1160px] px-6 pt-10 pb-20 sm:px-10 sm:pt-14 sm:pb-24">
        <button
          type="button"
          onClick={() => {
            soundEffects.playClick();
            onBack();
          }}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#666f64] transition-colors hover:text-[#111111] cursor-pointer"
        >
          <ArrowLeft size={15} />
          Volver a la tienda
        </button>

        <div className="mt-8 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          {/* Izquierda: Foto protagonista + tira de miniaturas */}
          <div className="lg:col-span-6">
            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-[#f6f7f5] p-8 sm:p-12">
              {currentImage ? (
                <img
                  src={currentImage}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="font-mono text-2xl font-bold uppercase tracking-widest text-[#b6bdb4]">
                  {product.brand}
                </span>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="mt-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 overflow-x-auto py-1">
                  {gallery.map((imgUrl, idx) => {
                    const active = idx === activeImgIdx;
                    return (
                      <button
                        key={`${imgUrl}-${idx}`}
                        type="button"
                        onClick={() => setActiveImgIdx(idx)}
                        aria-label={`Ver foto ${idx + 1}`}
                        className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#f6f7f5] p-1.5 transition-all cursor-pointer ${
                          active
                            ? 'ring-2 ring-[#111111]'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain"
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevImg}
                    aria-label="Foto anterior"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e3e6e1] text-[#666f64] transition-colors hover:border-[#111111] hover:text-[#111111] cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImg}
                    aria-label="Siguiente foto"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[#111111] text-white transition-colors hover:bg-[#c5e964] hover:text-[#17200b] cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Derecha: Tipografía limpia + bloque suave gris claro (#F5F5F5) + CTA WhatsApp */}
          <div className="lg:col-span-6 lg:pl-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#6d766b]">
              {product.brand} · {product.categoryLabel}
            </p>
            <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-[#111111] leading-tight sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-baseline gap-4">
              <span className="font-mono text-2xl font-semibold text-[#111111] sm:text-3xl">
                {formatPrice(product.priceUsd)}{' '}
                <span className="text-sm font-normal text-[#6f776d]">USD</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3b6a1b]">
                <span className="h-2 w-2 rounded-full bg-[#7ec426]" />
                {product.stock > 0 ? 'Disponible' : 'Consultar disponibilidad'}
              </span>
            </div>

            {/* Bloque único de destacados en gris humo suave (#F5F5F5) sin bordes ni sombras */}
            {highlightBullets.length > 0 && (
              <ul className="mt-8 space-y-2.5 rounded-2xl bg-[#f5f5f5] p-6 text-sm text-[#323831] leading-relaxed">
                {highlightBullets.map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#111111]"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => soundEffects.playClick()}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#111111] px-8 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#c5e964] hover:text-[#17200b]"
              >
                <MessageCircle size={17} />
                Consultar por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ESPECIFICACIONES — GRILLA TIPOGRÁFICA DE 3 COLUMNAS SIN BORDES (EDIFIER) */}
      {specRows.length > 0 && (
        <section className="mx-auto max-w-[1160px] border-t border-[#ecefeb] px-6 py-20 sm:px-10">
          <h2 className="text-2xl font-semibold tracking-tight text-[#111111] sm:text-3xl">
            Especificaciones
          </h2>

          <dl className="mt-10 grid grid-cols-1 gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {specRows.map((row) => (
              <div key={row.label}>
                <dt className="text-xs text-[#737b71]">{row.label}</dt>
                <dd className="mt-1.5 text-sm font-semibold text-[#111111]">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* 3. PREGUNTAS FRECUENTES — ACORDEÓN CON LÍNEAS FINAS 1px */}
      <section className="mx-auto max-w-[1160px] border-t border-[#ecefeb] px-6 py-20 sm:px-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[#111111] sm:text-3xl">
          Preguntas frecuentes
        </h2>

        <div className="mt-8 divide-y divide-[#e5e7e4] border-b border-[#e5e7e4]">
          {FAQ_ITEMS.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm font-medium text-[#111111] sm:text-base cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 text-[#6f776d] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-5 text-sm text-[#5c645a] leading-relaxed max-w-3xl">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. PRODUCTOS RELACIONADOS — SIN CAJAS */}
      {relatedProducts.length > 0 && (
        <section className="mx-auto max-w-[1160px] border-t border-[#ecefeb] px-6 py-20 sm:px-10">
          <h2 className="text-2xl font-semibold tracking-tight text-[#111111]">
            También te puede interesar
          </h2>
          <div className="mt-10 grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEffects.playClick();
                  onSelectProduct(item);
                }}
                className="group flex flex-col text-left cursor-pointer"
              >
                <span className="flex aspect-square w-full items-center justify-center overflow-hidden bg-[#f6f7f5] p-6">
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
                <span className="mt-1 text-sm font-medium text-[#111111] line-clamp-2 group-hover:underline">
                  {item.name}
                </span>
                <span className="mt-1.5 font-mono text-sm font-semibold text-[#111111]">
                  {formatPrice(item.priceUsd)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </article>
  );
};
