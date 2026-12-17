export const CUSTOM_BRANDS_STORAGE_KEY = 'mundoire_custom_brands_v1';
export const OTHER_BRAND_OPTION = '__OTHER__';

const BRAND_ICON_SLUGS: Record<string, string> = {
  acer: 'acer',
  amd: 'amd',
  asrock: 'asrock',
  asus: 'asus',
  'audio-technica': 'audiotechnica',
  benq: 'benq',
  'cooler master': 'coolermaster',
  corsair: 'corsair',
  dell: 'dell',
  elgato: 'elgato',
  gigabyte: 'gigabyte',
  hp: 'hp',
  intel: 'intel',
  jbl: 'jbl',
  kingston: 'kingstontechnology',
  lg: 'lg',
  logitech: 'logitech',
  msi: 'msi',
  nvidia: 'nvidia',
  nzxt: 'nzxt',
  razer: 'razer',
  republicofgamers: 'republicofgamers',
  rog: 'republicofgamers',
  samsung: 'samsung',
  seagate: 'seagate',
  sennheiser: 'sennheiser',
  sony: 'sony',
  steelseries: 'steelseries',
  'western digital': 'westerndigital',
};

/**
 * Devuelve una URL de logo vectorial liviano para marcas conocidas, o null si no tiene slug.
 */
export function getBrandLogoUrl(brand: string): string | null {
  const key = normalizeBrandName(brand).toLowerCase();
  const slug = BRAND_ICON_SLUGS[key];
  if (!slug) return null;
  return `https://cdn.simpleicons.org/${slug}/e6ece5`;
}

export const DEFAULT_CATALOG_BRANDS: readonly string[] = [
  'Acer',
  'AMD',
  'Antec',
  'AOC',
  'Arktek',
  'ASRock',
  'ASUS',
  'Audio-Technica',
  'be quiet!',
  'BenQ',
  'Biostar',
  'Cooler Master',
  'Corsair',
  'Cougar',
  'Crucial',
  'DeepCool',
  'Dell',
  'Elgato',
  'EVGA',
  'Fifine',
  'FSP',
  'G.Skill',
  'Gigabyte',
  'Glorious',
  'HP',
  'HyperX',
  'Intel',
  'JBL',
  'Keychron',
  'Kingston',
  'LG',
  'Lian Li',
  'Logitech',
  'Marvo',
  'Meetion',
  'MSI',
  'Noctua',
  'NVIDIA',
  'NZXT',
  'Patriot',
  'PNY',
  'Razer',
  'Redragon',
  'Samsung',
  'Sapphire',
  'Seagate',
  'Seasonic',
  'Sennheiser',
  'Sony',
  'SteelSeries',
  'T-Dagger',
  'TeamGroup',
  'Thermaltake',
  'ViewSonic',
  'Western Digital',
  'XFX',
  'XPG',
  'Zotac',
];

export function normalizeBrandName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

/**
 * Combina marcas base, marcas existentes en el catálogo de DB y marcas personalizadas,
 * deduplicando sin distinguir mayúsculas/minúsculas y ordenando alfabéticamente.
 */
export function mergeBrandOptions(
  catalogBrands: readonly string[],
  customBrands: readonly string[] = [],
  baseBrands: readonly string[] = DEFAULT_CATALOG_BRANDS,
): string[] {
  const byLower = new Map<string, string>();

  const insert = (raw: string) => {
    const cleaned = normalizeBrandName(raw);
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (!byLower.has(key)) {
      byLower.set(key, cleaned);
    }
  };

  baseBrands.forEach(insert);
  catalogBrands.forEach(insert);
  customBrands.forEach(insert);

  return Array.from(byLower.values()).sort((a, b) =>
    a.localeCompare(b, 'es', { sensitivity: 'base' }),
  );
}

/**
 * Devuelve la marca canónica si ya existe (case-insensitive) o la normalizada si es nueva.
 */
export function resolveCanonicalBrand(
  input: string,
  existingBrands: readonly string[],
): string {
  const cleaned = normalizeBrandName(input);
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  const match = existingBrands.find((b) => b.toLowerCase() === lower);
  return match ?? cleaned;
}

export function loadSavedCustomBrands(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_BRANDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string')
      .map(normalizeBrandName)
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function persistCustomBrand(
  rawBrand: string,
  existingBrands: readonly string[],
): { brand: string; customBrands: string[]; isNew: boolean } {
  const canonical = resolveCanonicalBrand(rawBrand, existingBrands);
  const current = loadSavedCustomBrands();
  if (!canonical) {
    return { brand: '', customBrands: current, isNew: false };
  }

  const alreadyKnown = existingBrands.some(
    (b) => b.toLowerCase() === canonical.toLowerCase(),
  );
  const alreadySaved = current.some(
    (b) => b.toLowerCase() === canonical.toLowerCase(),
  );

  const nextCustom = alreadySaved ? current : [...current, canonical];
  if (!alreadySaved && typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(
        CUSTOM_BRANDS_STORAGE_KEY,
        JSON.stringify(nextCustom),
      );
    } catch {
      // Ignorar si localStorage está bloqueado o lleno
    }
  }

  return {
    brand: canonical,
    customBrands: nextCustom,
    isNew: !alreadyKnown,
  };
}
