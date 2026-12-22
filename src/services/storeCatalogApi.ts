import { API_BASE_URL } from './apiConfig';
import type { ComponentItem } from '../types/pcBuilder';

export type StoreCategoryKey =
  | 'PERIPHERAL'
  | 'GPU'
  | 'CPU'
  | 'MOTHERBOARD'
  | 'RAM'
  | 'STORAGE'
  | 'CASE'
  | 'PSU'
  | 'COOLER';

export interface StoreDetailedSpec {
  label: string;
  value: string;
}

export interface StoreProduct {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: StoreCategoryKey;
  categoryLabel: string;
  peripheralCategory?: string;
  priceUsd: number;
  stock: number;
  imageUrl?: string;
  gallery: string[];
  highlights?: string;
  detailedSpecs: StoreDetailedSpec[];
  specs: Record<string, unknown>;
}

export const STORE_CATEGORY_LABELS: Record<StoreCategoryKey, string> = {
  PERIPHERAL: 'Periféricos',
  GPU: 'Tarjetas Gráficas',
  CPU: 'Procesadores',
  MOTHERBOARD: 'Placas Madre',
  RAM: 'Memorias RAM',
  STORAGE: 'Almacenamiento',
  CASE: 'Gabinetes',
  PSU: 'Fuentes de Poder',
  COOLER: 'Refrigeración',
};

const PERIPHERAL_LABELS: Record<string, string> = {
  MONITOR: 'Monitor',
  KEYBOARD: 'Teclado',
  MOUSE: 'Mouse',
  HEADSET: 'Audífonos',
  MOUSEPAD: 'Mousepad',
  WEBCAM: 'Webcam',
  MICROPHONE: 'Micrófono',
  SPEAKERS: 'Parlantes',
  AUDIO: 'Parlantes',
  CONTROLLER: 'Control Gamer',
  CAPTURE_CARD: 'Capturadora',
  UPS: 'UPS / Regulador',
  MESH: 'Redes Wi-Fi Mesh',
  LAPTOP: 'Laptop',
  ACCESSORY: 'Accesorio',
};

interface RawBackendCatalogItem {
  id: string;
  sku?: string;
  name: string;
  brand: string;
  priceUsd: number;
  stock?: number;
  imageUrl?: string;
  specs?: Record<string, unknown>;
}

function dedupeGallery(primary?: string, galleryRaw?: unknown): string[] {
  const list: string[] = [];
  if (typeof primary === 'string' && primary.trim()) {
    list.push(primary.trim());
  }
  if (Array.isArray(galleryRaw)) {
    for (const entry of galleryRaw) {
      if (typeof entry === 'string' && entry.trim() && !list.includes(entry.trim())) {
        list.push(entry.trim());
      }
    }
  }
  return list;
}

function extractDetailedSpecs(rawSpecs: Record<string, unknown>): StoreDetailedSpec[] {
  const raw = rawSpecs.detailedSpecs;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((entry) => ({
      label: typeof entry.label === 'string' ? entry.label.trim() : '',
      value: typeof entry.value === 'string' ? entry.value.trim() : '',
    }))
    .filter((entry) => entry.label.length > 0 && entry.value.length > 0);
}

export function mapComponentItemToStoreProduct(item: ComponentItem): StoreProduct {
  const category = item.category.toUpperCase() as StoreCategoryKey;
  const gallery = dedupeGallery(item.stillImage, item.alternateImage ? [item.alternateImage] : []);
  return {
    id: item.id,
    sku: item.id,
    name: item.name,
    brand: item.brand,
    category,
    categoryLabel: STORE_CATEGORY_LABELS[category] ?? category,
    priceUsd: item.priceUSD,
    stock: 1,
    ...(gallery[0] ? { imageUrl: gallery[0] } : {}),
    gallery,
    highlights: item.description,
    detailedSpecs: [],
    specs: { ...item.specs },
  };
}

export function mapRawBackendToStoreProduct(raw: RawBackendCatalogItem): StoreProduct | null {
  const specs = raw.specs ?? {};
  const rawCat = String(specs.category ?? '').toUpperCase() as StoreCategoryKey;
  if (!(rawCat in STORE_CATEGORY_LABELS)) return null;

  const peripheralSub =
    typeof specs.peripheralCategory === 'string'
      ? specs.peripheralCategory.toUpperCase()
      : undefined;
  const gallery = dedupeGallery(raw.imageUrl, specs.galleryImages);
  const categoryLabel =
    rawCat === 'PERIPHERAL' && peripheralSub && PERIPHERAL_LABELS[peripheralSub]
      ? PERIPHERAL_LABELS[peripheralSub]
      : STORE_CATEGORY_LABELS[rawCat];

  return {
    id: raw.id,
    sku: raw.sku ?? raw.id,
    name: raw.name,
    brand: raw.brand,
    category: rawCat,
    categoryLabel,
    ...(peripheralSub ? { peripheralCategory: peripheralSub } : {}),
    priceUsd: Number(raw.priceUsd) || 0,
    stock: typeof raw.stock === 'number' ? raw.stock : 1,
    ...(gallery[0] ? { imageUrl: gallery[0] } : {}),
    gallery,
    ...(typeof specs.highlights === 'string' && specs.highlights.trim()
      ? { highlights: specs.highlights.trim() }
      : {}),
    detailedSpecs: extractDetailedSpecs(specs),
    specs,
  };
}

export async function fetchStoreCatalog(
  fallbackCatalog: ComponentItem[],
): Promise<StoreProduct[]> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`${API_BASE_URL}/hardware/catalog?includePeripherals=true`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      return fallbackCatalog.map(mapComponentItemToStoreProduct);
    }
    const json = (await res.json()) as { data?: RawBackendCatalogItem[] };
    if (!Array.isArray(json.data) || json.data.length === 0) {
      return fallbackCatalog.map(mapComponentItemToStoreProduct);
    }
    const mapped = json.data
      .map(mapRawBackendToStoreProduct)
      .filter((item): item is StoreProduct => Boolean(item));
    return mapped.length > 0 ? mapped : fallbackCatalog.map(mapComponentItemToStoreProduct);
  } catch {
    return fallbackCatalog.map(mapComponentItemToStoreProduct);
  } finally {
    window.clearTimeout(timeout);
  }
}
