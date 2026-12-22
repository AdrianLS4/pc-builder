import { z } from 'zod';
import type { ComponentSpecs } from '../../../../hardware/domain/entities.ts';
import type { ComponentCategory } from '../../../../hardware/domain/value-objects.ts';
import { ComponentCategorySchema } from './hardware.schema.ts';

export const AdminCatalogCategorySchema = z.union([
  ComponentCategorySchema,
  z.literal('PERIPHERAL'),
]);

export type AdminCatalogCategory = z.infer<typeof AdminCatalogCategorySchema>;

export const PERIPHERAL_SUBCATEGORIES = [
  'MONITOR',
  'KEYBOARD',
  'MOUSE',
  'HEADSET',
  'MOUSEPAD',
  'WEBCAM',
  'MICROPHONE',
  'SPEAKERS',
  'ACCESSORY',
] as const;

const SpecsPayloadSchema = z
  .object({
    category: AdminCatalogCategorySchema,
  })
  .passthrough();

const ImageUrlItemSchema = z
  .string()
  .trim()
  .refine((val) => /^https?:\/\/.+|^\/.+/i.test(val), 'Cada imagen debe ser una URL válida.');

export const CreateAdminComponentSchema = z
  .object({
    sku: z.string().trim().min(1).max(120).optional(),
    name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(200),
    brand: z.string().trim().min(1, 'La marca es obligatoria.').max(100),
    priceUsd: z.coerce.number().min(0, 'El precio no puede ser negativo.'),
    stock: z.coerce.number().int().min(0, 'El stock no puede ser negativo.').default(1),
    imageUrl: z.string().trim().nullable().optional().or(z.literal('')),
    images: z.array(ImageUrlItemSchema).optional(),
    specs: SpecsPayloadSchema,
  })
  .superRefine((data, ctx) => {
    if (!data.images) return;
    const isPeripheral = data.specs.category === 'PERIPHERAL';
    const max = isPeripheral ? 8 : 2;
    if (data.images.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['images'],
        message: 'Debés agregar al menos 1 imagen.',
      });
    } else if (data.images.length > max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['images'],
        message: isPeripheral
          ? 'Los periféricos admiten un máximo de 8 imágenes.'
          : 'Los componentes admiten un máximo de 2 imágenes.',
      });
    }
  });

export const UpdateAdminComponentSchema = z
  .object({
    sku: z.string().trim().min(1).max(120).optional(),
    name: z.string().trim().min(2).max(200).optional(),
    brand: z.string().trim().min(1).max(100).optional(),
    priceUsd: z.coerce.number().min(0).optional(),
    stock: z.coerce.number().int().min(0).optional(),
    imageUrl: z.string().trim().nullable().optional().or(z.literal('')),
    images: z.array(ImageUrlItemSchema).optional(),
    specs: SpecsPayloadSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.images) return;
    const isPeripheral = data.specs?.category === 'PERIPHERAL';
    const max = isPeripheral ? 8 : 2;
    if (data.images.length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['images'],
        message: 'Debés mantener al menos 1 imagen.',
      });
    } else if (data.images.length > max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['images'],
        message: isPeripheral
          ? 'Los periféricos admiten un máximo de 8 imágenes.'
          : 'Los componentes admiten un máximo de 2 imágenes.',
      });
    }
  });

function toNumber(value: unknown, fallback: number): number {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

function toStringArray(value: unknown, fallback: string[]): string[] {
  if (Array.isArray(value)) {
    const cleaned = value.map((item) => String(item).trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : fallback;
  }
  if (typeof value === 'string' && value.trim()) {
    const cleaned = value.split(',').map((item) => item.trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : fallback;
  }
  return fallback;
}

export function generateFallbackSku(brand: string, name: string): string {
  const slug = `${brand}-${name}`
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${slug || 'ART'}-${suffix}`;
}

export function normalizeAdminComponentSpecs(
  category: AdminCatalogCategory,
  raw: Record<string, unknown>,
  galleryImages?: readonly string[],
): ComponentSpecs {
  const galleryMeta =
    galleryImages && galleryImages.length > 0 ? { galleryImages: [...galleryImages] } : {};

  const rawDetailed = Array.isArray(raw.detailedSpecs) ? raw.detailedSpecs : [];
  const normalizedDetailedSpecs = rawDetailed
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((entry) => ({
      label: typeof entry.label === 'string' ? entry.label.trim().slice(0, 60) : '',
      value: typeof entry.value === 'string' ? entry.value.trim().slice(0, 140) : '',
    }))
    .filter((entry) => entry.label.length > 0 && entry.value.length > 0)
    .slice(0, 24);
  const detailedSpecsMeta =
    normalizedDetailedSpecs.length > 0 ? { detailedSpecs: normalizedDetailedSpecs } : {};

  if (category === 'PERIPHERAL') {
    const sub = PERIPHERAL_SUBCATEGORIES.includes(
      String(raw.peripheralCategory) as (typeof PERIPHERAL_SUBCATEGORIES)[number],
    )
      ? String(raw.peripheralCategory)
      : 'ACCESSORY';

    return {
      category: 'PERIPHERAL',
      peripheralCategory: sub,
      ...(typeof raw.highlights === 'string' && raw.highlights.trim()
        ? { highlights: raw.highlights.trim() }
        : {}),
      ...detailedSpecsMeta,
      ...galleryMeta,
    } as unknown as ComponentSpecs;
  }

  const componentCategory = category as ComponentCategory;
  let base: ComponentSpecs;

  switch (componentCategory) {
    case 'CPU': {
      const supportedRam = toStringArray(raw.supportedRam, ['DDR5']).filter(
        (r): r is 'DDR4' | 'DDR5' => r === 'DDR4' || r === 'DDR5',
      );
      base = {
        category: 'CPU',
        socket: String(raw.socket || 'AM5').trim(),
        tdpWatts: toNumber(raw.tdpWatts, 65),
        supportedRam: supportedRam.length > 0 ? supportedRam : ['DDR5'],
        includesCooler: Boolean(raw.includesCooler),
        ...(typeof raw.hasIntegratedGraphics === 'boolean'
          ? { hasIntegratedGraphics: raw.hasIntegratedGraphics }
          : {}),
      };
      break;
    }
    case 'MOTHERBOARD': {
      const formFactor = ['Mini-ITX', 'Micro-ATX', 'ATX', 'E-ATX'].includes(String(raw.formFactor))
        ? (String(raw.formFactor) as 'Mini-ITX' | 'Micro-ATX' | 'ATX' | 'E-ATX')
        : 'ATX';
      const ramStandard = raw.ramStandard === 'DDR4' ? 'DDR4' : 'DDR5';
      base = {
        category: 'MOTHERBOARD',
        socket: String(raw.socket || 'AM5').trim(),
        formFactor,
        ramStandard,
        ramSlots: Math.max(1, Math.round(toNumber(raw.ramSlots, 4))),
        maxRamGb: Math.max(16, Math.round(toNumber(raw.maxRamGb, 128))),
        m2Slots: Math.round(toNumber(raw.m2Slots, 2)),
        sataPorts: Math.round(toNumber(raw.sataPorts, 4)),
        tdpWatts: toNumber(raw.tdpWatts, 35),
      };
      break;
    }
    case 'RAM':
      base = {
        category: 'RAM',
        standard: raw.standard === 'DDR4' ? 'DDR4' : 'DDR5',
        modulesCount: Math.max(1, Math.round(toNumber(raw.modulesCount, 2))),
        capacityPerModuleGb: Math.max(4, Math.round(toNumber(raw.capacityPerModuleGb, 16))),
        speedMhz: Math.max(1600, Math.round(toNumber(raw.speedMhz, 5200))),
        tdpWatts: toNumber(raw.tdpWatts, 10),
      };
      break;
    case 'GPU':
      base = {
        category: 'GPU',
        vramGb: Math.max(2, Math.round(toNumber(raw.vramGb, 8))),
        tdpWatts: toNumber(raw.tdpWatts, 180),
        lengthMm: Math.max(120, Math.round(toNumber(raw.lengthMm, 260))),
        recommendedPsuWatts: Math.max(300, Math.round(toNumber(raw.recommendedPsuWatts, 650))),
      };
      break;
    case 'STORAGE': {
      const iface =
        raw.interfaceType === 'NVMe_PCIe_5' || raw.interfaceType === 'SATA_3'
          ? raw.interfaceType
          : 'NVMe_PCIe_4';
      base = {
        category: 'STORAGE',
        interfaceType: iface,
        capacityGb: Math.max(120, Math.round(toNumber(raw.capacityGb, 1000))),
        tdpWatts: toNumber(raw.tdpWatts, 8),
      };
      break;
    }
    case 'PSU': {
      const validRatings = [
        '80+ White',
        '80+ Bronze',
        '80+ Gold',
        '80+ Platinum',
        '80+ Titanium',
      ] as const;
      const rating = validRatings.includes(raw.efficiencyRating as (typeof validRatings)[number])
        ? (raw.efficiencyRating as (typeof validRatings)[number])
        : '80+ Bronze';
      base = {
        category: 'PSU',
        wattage: Math.max(300, Math.round(toNumber(raw.wattage, 650))),
        efficiencyRating: rating,
        modular: Boolean(raw.modular),
      };
      break;
    }
    case 'CASE': {
      const supportedFormFactors = toStringArray(raw.supportedFormFactors, ['ATX', 'Micro-ATX', 'Mini-ITX']).filter(
        (f): f is 'Mini-ITX' | 'Micro-ATX' | 'ATX' | 'E-ATX' =>
          f === 'Mini-ITX' || f === 'Micro-ATX' || f === 'ATX' || f === 'E-ATX',
      );
      base = {
        category: 'CASE',
        supportedFormFactors:
          supportedFormFactors.length > 0 ? supportedFormFactors : ['ATX', 'Micro-ATX', 'Mini-ITX'],
        maxGpuLengthMm: Math.max(180, Math.round(toNumber(raw.maxGpuLengthMm, 360))),
        maxCoolerHeightMm: Math.max(80, Math.round(toNumber(raw.maxCoolerHeightMm, 165))),
      };
      break;
    }
    case 'COOLER':
      base = {
        category: 'COOLER',
        supportedSockets: toStringArray(raw.supportedSockets, ['AM4', 'AM5', 'LGA1700']),
        heightMm: Math.max(30, Math.round(toNumber(raw.heightMm, 155))),
        maxTdpCapacityWatts: Math.max(65, Math.round(toNumber(raw.maxTdpCapacityWatts, 180))),
        isLiquidAio: Boolean(raw.isLiquidAio),
        tdpWatts: toNumber(raw.tdpWatts, 10),
      };
      break;
  }

  return { ...base, ...detailedSpecsMeta, ...galleryMeta } as ComponentSpecs;
}
