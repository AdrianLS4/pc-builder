import { z } from 'zod';
import {
  AdminItemKind,
  validateArticleImagesCount,
} from '../../utils/imageWebpConverter.ts';

export type ComponentAdminCategory =
  | 'CPU'
  | 'MOTHERBOARD'
  | 'RAM'
  | 'GPU'
  | 'STORAGE'
  | 'PSU'
  | 'CASE'
  | 'COOLER';

export type AdminCategory = ComponentAdminCategory | 'PERIPHERAL';

export type PeripheralSubcategory =
  | 'MONITOR'
  | 'KEYBOARD'
  | 'MOUSE'
  | 'HEADSET'
  | 'MOUSEPAD'
  | 'WEBCAM'
  | 'MICROPHONE'
  | 'SPEAKERS'
  | 'ACCESSORY';

export interface DetailedSpecItem {
  label: string;
  value: string;
}

export interface AdminArticleRecord {
  id: string;
  sku: string;
  name: string;
  brand: string;
  priceUsd: number;
  stock: number;
  imageUrl?: string;
  specs: Record<string, unknown> & {
    category: AdminCategory;
    peripheralCategory?: PeripheralSubcategory;
    galleryImages?: string[];
    detailedSpecs?: DetailedSpecItem[];
  };
}

export interface SpecFieldConfig {
  key: string;
  label: string;
  kind: 'text' | 'textarea' | 'number' | 'select' | 'boolean' | 'multiselect';
  options?: string[];
  placeholder?: string;
  required?: boolean;
}

export const ADMIN_CATEGORY_OPTIONS: { value: ComponentAdminCategory; label: string }[] = [
  { value: 'CPU', label: 'Procesador (CPU)' },
  { value: 'MOTHERBOARD', label: 'Tarjeta Madre' },
  { value: 'RAM', label: 'Memoria RAM' },
  { value: 'GPU', label: 'Tarjeta Gráfica (GPU)' },
  { value: 'STORAGE', label: 'Almacenamiento' },
  { value: 'PSU', label: 'Fuente de Poder (PSU)' },
  { value: 'CASE', label: 'Gabinete (Case)' },
  { value: 'COOLER', label: 'Refrigeración (Cooler)' },
];

export const PERIPHERAL_SUBCATEGORY_OPTIONS: { value: PeripheralSubcategory; label: string }[] = [
  { value: 'MONITOR', label: 'Monitor' },
  { value: 'KEYBOARD', label: 'Teclado' },
  { value: 'MOUSE', label: 'Mouse' },
  { value: 'HEADSET', label: 'Audífonos / Headset' },
  { value: 'MOUSEPAD', label: 'Mousepad' },
  { value: 'WEBCAM', label: 'Webcam' },
  { value: 'MICROPHONE', label: 'Micrófono' },
  { value: 'SPEAKERS', label: 'Parlantes' },
  { value: 'ACCESSORY', label: 'Accesorio' },
];

/** Estado vacío limpio para creación (sin pre-llenar valores por defecto). */
export const CATEGORY_SPEC_EMPTY: Record<AdminCategory, Record<string, unknown>> = {
  CPU: {
    category: 'CPU',
    socket: '',
    tdpWatts: '',
    supportedRam: [],
    includesCooler: false,
    hasIntegratedGraphics: false,
  },
  MOTHERBOARD: {
    category: 'MOTHERBOARD',
    socket: '',
    formFactor: '',
    ramStandard: '',
    ramSlots: '',
    maxRamGb: '',
    m2Slots: '',
    sataPorts: '',
    tdpWatts: '',
  },
  RAM: {
    category: 'RAM',
    standard: '',
    modulesCount: '',
    capacityPerModuleGb: '',
    speedMhz: '',
    tdpWatts: '',
  },
  GPU: {
    category: 'GPU',
    vramGb: '',
    tdpWatts: '',
    lengthMm: '',
    recommendedPsuWatts: '',
  },
  STORAGE: {
    category: 'STORAGE',
    interfaceType: '',
    capacityGb: '',
    tdpWatts: '',
  },
  PSU: {
    category: 'PSU',
    wattage: '',
    efficiencyRating: '',
    modular: false,
  },
  CASE: {
    category: 'CASE',
    supportedFormFactors: [],
    maxGpuLengthMm: '',
    maxCoolerHeightMm: '',
  },
  COOLER: {
    category: 'COOLER',
    supportedSockets: [],
    heightMm: '',
    maxTdpCapacityWatts: '',
    isLiquidAio: false,
    tdpWatts: '',
  },
  PERIPHERAL: {
    category: 'PERIPHERAL',
    peripheralCategory: 'MONITOR',
    highlights: '',
  },
};

/** Alias de compatibilidad para fallbacks donde se requiere estructura base. */
export const CATEGORY_SPEC_DEFAULTS = CATEGORY_SPEC_EMPTY;

export const CATEGORY_SPEC_FIELDS: Record<AdminCategory, SpecFieldConfig[]> = {
  CPU: [
    { key: 'socket', label: 'Socket *', kind: 'select', required: true, options: ['AM4', 'AM5', 'LGA1151', 'LGA1200', 'LGA1700', 'LGA1851'] },
    { key: 'tdpWatts', label: 'TDP (W) *', kind: 'number', required: true, placeholder: 'Ej. 65' },
    { key: 'supportedRam', label: 'RAM Soportada *', kind: 'multiselect', required: true, options: ['DDR4', 'DDR5'] },
    { key: 'includesCooler', label: 'Incluye Cooler de fábrica', kind: 'boolean' },
    { key: 'hasIntegratedGraphics', label: 'Gráficos integrados', kind: 'boolean' },
  ],
  MOTHERBOARD: [
    { key: 'socket', label: 'Socket *', kind: 'select', required: true, options: ['AM4', 'AM5', 'LGA1151', 'LGA1200', 'LGA1700', 'LGA1851'] },
    { key: 'formFactor', label: 'Factor de Forma *', kind: 'select', required: true, options: ['ATX', 'Micro-ATX', 'Mini-ITX', 'E-ATX'] },
    { key: 'ramStandard', label: 'Estándar RAM *', kind: 'select', required: true, options: ['DDR4', 'DDR5'] },
    { key: 'ramSlots', label: 'Ranuras RAM *', kind: 'number', required: true, placeholder: 'Ej. 4' },
    { key: 'maxRamGb', label: 'RAM Máxima (GB) *', kind: 'number', required: true, placeholder: 'Ej. 128' },
    { key: 'm2Slots', label: 'Puertos M.2', kind: 'number', placeholder: 'Ej. 2' },
    { key: 'sataPorts', label: 'Puertos SATA', kind: 'number', placeholder: 'Ej. 4' },
    { key: 'tdpWatts', label: 'Consumo Base (W)', kind: 'number', placeholder: 'Ej. 35' },
  ],
  RAM: [
    { key: 'standard', label: 'Estándar *', kind: 'select', required: true, options: ['DDR4', 'DDR5'] },
    { key: 'modulesCount', label: 'Módulos *', kind: 'number', required: true, placeholder: 'Ej. 2' },
    { key: 'capacityPerModuleGb', label: 'GB por módulo *', kind: 'number', required: true, placeholder: 'Ej. 16' },
    { key: 'speedMhz', label: 'Velocidad (MHz) *', kind: 'number', required: true, placeholder: 'Ej. 6000' },
    { key: 'tdpWatts', label: 'TDP (W)', kind: 'number', placeholder: 'Ej. 10' },
  ],
  GPU: [
    { key: 'vramGb', label: 'VRAM (GB) *', kind: 'number', required: true, placeholder: 'Ej. 12' },
    { key: 'tdpWatts', label: 'TDP (W) *', kind: 'number', required: true, placeholder: 'Ej. 200' },
    { key: 'lengthMm', label: 'Largo físico (mm) *', kind: 'number', required: true, placeholder: 'Ej. 280' },
    { key: 'recommendedPsuWatts', label: 'Fuente recomendada (W) *', kind: 'number', required: true, placeholder: 'Ej. 650' },
  ],
  STORAGE: [
    { key: 'interfaceType', label: 'Interfaz *', kind: 'select', required: true, options: ['NVMe_PCIe_4', 'NVMe_PCIe_5', 'SATA_3'] },
    { key: 'capacityGb', label: 'Capacidad (GB) *', kind: 'number', required: true, placeholder: 'Ej. 1000' },
    { key: 'tdpWatts', label: 'TDP (W)', kind: 'number', placeholder: 'Ej. 8' },
  ],
  PSU: [
    { key: 'wattage', label: 'Potencia (W) *', kind: 'number', required: true, placeholder: 'Ej. 750' },
    { key: 'efficiencyRating', label: 'Certificación *', kind: 'select', required: true, options: ['80+ White', '80+ Bronze', '80+ Gold', '80+ Platinum', '80+ Titanium'] },
    { key: 'modular', label: 'Cableado modular', kind: 'boolean' },
  ],
  CASE: [
    { key: 'supportedFormFactors', label: 'Placas soportadas *', kind: 'multiselect', required: true, options: ['ATX', 'Micro-ATX', 'Mini-ITX', 'E-ATX'] },
    { key: 'maxGpuLengthMm', label: 'Largo máx. GPU (mm) *', kind: 'number', required: true, placeholder: 'Ej. 360' },
    { key: 'maxCoolerHeightMm', label: 'Alto máx. Cooler (mm) *', kind: 'number', required: true, placeholder: 'Ej. 165' },
  ],
  COOLER: [
    { key: 'supportedSockets', label: 'Sockets compatibles *', kind: 'multiselect', required: true, options: ['AM4', 'AM5', 'LGA1151', 'LGA1200', 'LGA1700', 'LGA1851'] },
    { key: 'heightMm', label: 'Altura / Radiador (mm) *', kind: 'number', required: true, placeholder: 'Ej. 155' },
    { key: 'maxTdpCapacityWatts', label: 'Disipación máx. (W) *', kind: 'number', required: true, placeholder: 'Ej. 220' },
    { key: 'tdpWatts', label: 'Consumo (W)', kind: 'number', placeholder: 'Ej. 10' },
    { key: 'isLiquidAio', label: 'Refrigeración líquida AIO', kind: 'boolean' },
  ],
  PERIPHERAL: [
    {
      key: 'highlights',
      label: 'Descripción / Características *',
      kind: 'textarea',
      required: true,
      placeholder: 'Escribe características, detalles clave, conectividad, tamaño o qué incluye la caja...',
    },
  ],
};

export const articleFormSchema = z
  .object({
    itemKind: z.enum(['COMPONENT', 'PERIPHERAL']),
    sku: z.string().trim().max(120),
    name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(200),
    brand: z.string().trim().min(1, 'Falta la marca').max(100),
    category: z.enum([
      'CPU',
      'MOTHERBOARD',
      'RAM',
      'GPU',
      'STORAGE',
      'PSU',
      'CASE',
      'COOLER',
      'PERIPHERAL',
    ]),
    peripheralCategory: z.enum([
      'MONITOR',
      'KEYBOARD',
      'MOUSE',
      'HEADSET',
      'MOUSEPAD',
      'WEBCAM',
      'MICROPHONE',
      'SPEAKERS',
      'ACCESSORY',
    ]),
    priceUsd: z
      .string()
      .trim()
      .min(1, 'Falta el precio')
      .refine((v) => Number.isFinite(Number(v)) && Number(v) > 0, 'Debe ser mayor a 0'),
    stock: z
      .string()
      .trim()
      .refine(
        (v) => v === '' || (Number.isInteger(Number(v)) && Number(v) >= 0),
        'Entero mayor o igual a 0',
      ),
    images: z.array(z.string().trim().min(1)),
    specs: z.record(z.string(), z.unknown()),
  })
  .superRefine((data, ctx) => {
    const imgCheck = validateArticleImagesCount(data.itemKind as AdminItemKind, data.images.length);
    if (!imgCheck.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['images'],
        message: imgCheck.error ?? 'Revisá las imágenes',
      });
    }

    const effectiveCategory: AdminCategory =
      data.itemKind === 'PERIPHERAL' ? 'PERIPHERAL' : data.category === 'PERIPHERAL' ? 'CPU' : data.category;
    const fields = CATEGORY_SPEC_FIELDS[effectiveCategory] ?? [];

    for (const field of fields) {
      if (!field.required) continue;
      const val = data.specs?.[field.key];

      if (field.kind === 'multiselect') {
        if (!Array.isArray(val) || val.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['specs', field.key],
            message: 'Elegí al menos uno',
          });
        }
      } else if (field.kind === 'number') {
        const str = val === undefined || val === null ? '' : String(val).trim();
        const num = Number(str);
        if (str === '' || !Number.isFinite(num) || num <= 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['specs', field.key],
            message: 'Requerido',
          });
        }
      } else {
        const str = val === undefined || val === null ? '' : String(val).trim();
        if (str.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['specs', field.key],
            message: field.kind === 'select' ? 'Seleccioná una opción' : 'Campo requerido',
          });
        }
      }
    }
  });

export type ArticleFormValues = z.infer<typeof articleFormSchema>;

export interface AdminArticleMutationPayload {
  sku?: string;
  name: string;
  brand: string;
  priceUsd: number;
  stock: number;
  imageUrl: string | null;
  images: string[];
  specs: Record<string, unknown> & { category: AdminCategory };
}

export function extractArticleGallery(article?: AdminArticleRecord | null): string[] {
  if (!article) return [];
  const rawGallery = Array.isArray(article.specs?.galleryImages)
    ? article.specs.galleryImages.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
    : [];
  if (rawGallery.length > 0) return rawGallery;
  return article.imageUrl?.trim() ? [article.imageUrl.trim()] : [];
}

export function articleToFormValues(article?: AdminArticleRecord | null): ArticleFormValues {
  if (!article) {
    return {
      itemKind: 'COMPONENT',
      sku: '',
      name: '',
      brand: '',
      category: 'CPU',
      peripheralCategory: 'MONITOR',
      priceUsd: '',
      stock: '',
      images: [],
      specs: { ...CATEGORY_SPEC_EMPTY.CPU },
    };
  }

  const isPeripheral = article.specs.category === 'PERIPHERAL';
  const category = article.specs.category;
  const peripheralCategory = (article.specs.peripheralCategory ?? 'MONITOR') as PeripheralSubcategory;

  return {
    itemKind: isPeripheral ? 'PERIPHERAL' : 'COMPONENT',
    sku: article.sku,
    name: article.name,
    brand: article.brand,
    category,
    peripheralCategory,
    priceUsd: String(article.priceUsd),
    stock: String(article.stock),
    images: extractArticleGallery(article),
    specs: {
      ...CATEGORY_SPEC_EMPTY[category],
      ...article.specs,
      category,
    },
  };
}

export function formValuesToPayload(
  values: ArticleFormValues,
  resolvedImages?: string[],
): AdminArticleMutationPayload {
  const finalImages = (resolvedImages ?? values.images).filter((u) => u.trim().length > 0);
  const effectiveCategory: AdminCategory =
    values.itemKind === 'PERIPHERAL' ? 'PERIPHERAL' : values.category === 'PERIPHERAL' ? 'CPU' : values.category;
  const parsedStock = values.stock.trim() === '' ? 0 : Math.max(0, Math.round(Number(values.stock)));

  const cleanedSpecs: Record<string, unknown> = {
    category: effectiveCategory,
    galleryImages: finalImages,
  };

  if (effectiveCategory === 'PERIPHERAL') {
    cleanedSpecs.peripheralCategory = values.peripheralCategory;
    if (typeof values.specs.highlights === 'string' && values.specs.highlights.trim()) {
      cleanedSpecs.highlights = values.specs.highlights.trim();
    }
  } else {
    for (const field of CATEGORY_SPEC_FIELDS[effectiveCategory]) {
      const rawVal = values.specs[field.key];
      if (field.kind === 'number') {
        if (rawVal !== '' && rawVal !== undefined && rawVal !== null && Number.isFinite(Number(rawVal))) {
          cleanedSpecs[field.key] = Number(rawVal);
        }
      } else if (field.kind === 'boolean') {
        cleanedSpecs[field.key] = Boolean(rawVal);
      } else if (field.kind === 'multiselect') {
        cleanedSpecs[field.key] = Array.isArray(rawVal) ? rawVal : [];
      } else if (typeof rawVal === 'string' && rawVal.trim()) {
        cleanedSpecs[field.key] = rawVal.trim();
      }
    }
  }

  const rawDetailed = Array.isArray(values.specs.detailedSpecs)
    ? (values.specs.detailedSpecs as DetailedSpecItem[])
    : [];
  const cleanedDetailed = rawDetailed
    .map((entry) => ({
      label: typeof entry?.label === 'string' ? entry.label.trim() : '',
      value: typeof entry?.value === 'string' ? entry.value.trim() : '',
    }))
    .filter((entry) => entry.label.length > 0 && entry.value.length > 0)
    .slice(0, 24);
  if (cleanedDetailed.length > 0) {
    cleanedSpecs.detailedSpecs = cleanedDetailed;
  }

  return {
    ...(values.sku.trim() ? { sku: values.sku.trim() } : {}),
    name: values.name.trim(),
    brand: values.brand.trim(),
    priceUsd: Number(values.priceUsd),
    stock: parsedStock,
    imageUrl: finalImages[0] ?? null,
    images: finalImages,
    specs: cleanedSpecs as Record<string, unknown> & { category: AdminCategory },
  };
}
