import { z } from 'zod';

export const SOCIAL_PLATFORMS = [
  'instagram',
  'tiktok',
  'facebook',
  'youtube',
  'x',
  'whatsapp',
  'telegram',
  'web',
] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
}

export interface PublicSiteSettings {
  whatsappPhone: string;
  contactEmail: string;
  socialLinks: SocialLinkItem[];
  updatedAt?: string | null;
}

export const DEFAULT_WHATSAPP_PHONE = '584241734756';
export const DEFAULT_CONTACT_EMAIL = 'mundo.ire@gmail.com';

export interface ExcelColumnMappingSettings {
  mode: 'auto' | 'manual';
  nameCol: string;
  skuCol: string;
  brandCol: string;
  priceCol: string;
  imageCol: string;
}

export const DEFAULT_EXCEL_COLUMN_MAPPING: ExcelColumnMappingSettings = {
  mode: 'auto',
  nameCol: 'A',
  skuCol: 'B',
  brandCol: 'C',
  priceCol: 'D',
  imageCol: 'G',
};

const RequiredExcelColSchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine((v) => /^[A-Z]$/.test(v), 'Elegí una columna válida (A-Z)');

const OptionalExcelColSchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine((v) => v === '' || /^[A-Z]$/.test(v), 'Elegí una columna válida (A-Z) o dejala vacía');

export const ExcelColumnMappingSchema = z
  .object({
    mode: z.enum(['auto', 'manual']),
    nameCol: RequiredExcelColSchema,
    skuCol: OptionalExcelColSchema.default(''),
    brandCol: OptionalExcelColSchema.default(''),
    priceCol: RequiredExcelColSchema,
    imageCol: OptionalExcelColSchema.default(''),
  })
  .refine((d) => d.nameCol !== d.priceCol, {
    path: ['priceCol'],
    message: 'El precio no puede estar en la misma columna que el nombre',
  });

export const DEFAULT_SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'instagram-default',
    platform: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/mundo_ire/',
  },
];

export function sanitizeWhatsappPhone(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

export function isSafeHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const SocialLinkSchema = z.object({
  id: z.string().trim().min(1).max(64),
  platform: z.enum(SOCIAL_PLATFORMS),
  label: z.string().trim().min(1, 'Falta el nombre').max(40, 'Máximo 40 caracteres'),
  url: z
    .string()
    .trim()
    .min(1, 'Falta el enlace')
    .max(300, 'URL demasiado larga')
    .refine(isSafeHttpsUrl, 'Debe empezar con https://'),
});

export const UpdatePublicSettingsSchema = z.object({
  whatsappPhone: z
    .string()
    .transform(sanitizeWhatsappPhone)
    .refine(
      (digits) => digits.length >= 8 && digits.length <= 15,
      'Ingresá entre 8 y 15 dígitos con código de país',
    ),
  contactEmail: z
    .string()
    .trim()
    .email('Ingresá un correo válido')
    .max(160)
    .optional(),
  socialLinks: z.array(SocialLinkSchema).max(10, 'Máximo 10 redes sociales'),
});

export const UpdateAiKeySchema = z
  .object({
    currentPassword: z
      .string()
      .min(6, 'Ingresá tu contraseña actual para confirmar'),
    geminiApiKey: z.string().trim().max(240).optional().default(''),
    resetToDefault: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (!data.resetToDefault) {
      if (!data.geminiApiKey || data.geminiApiKey.length < 20) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['geminiApiKey'],
          message: 'La API Key es demasiado corta',
        });
      } else if (/\s/.test(data.geminiApiKey)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['geminiApiKey'],
          message: 'La API Key no puede contener espacios',
        });
      }
    }
  });
