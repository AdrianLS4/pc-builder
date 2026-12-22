import { API_BASE_URL } from './apiConfig';

export type SocialPlatform =
  | 'instagram'
  | 'tiktok'
  | 'facebook'
  | 'youtube'
  | 'x'
  | 'whatsapp'
  | 'telegram'
  | 'web';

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

export interface AdminAiKeyStatus {
  hasCustomKey: boolean;
  maskedHint: string | null;
  source: 'custom' | 'env';
  updatedAt: string | null;
}

export interface ExcelColumnMapping {
  mode: 'auto' | 'manual';
  nameCol: string;
  skuCol: string;
  brandCol: string;
  priceCol: string;
  imageCol: string;
}

export interface ExcelGridPreview {
  columns: string[];
  rows: string[][];
}

export const DEFAULT_EXCEL_MAPPING: ExcelColumnMapping = {
  mode: 'auto',
  nameCol: 'A',
  skuCol: 'B',
  brandCol: 'C',
  priceCol: 'D',
  imageCol: 'G',
};

export interface AdminSiteSettings extends PublicSiteSettings {
  aiKey: AdminAiKeyStatus;
  excelMapping?: ExcelColumnMapping;
}

export const DEFAULT_SITE_SETTINGS: PublicSiteSettings = {
  whatsappPhone: '584241734756',
  contactEmail: 'mundo.ire@gmail.com',
  socialLinks: [
    {
      id: 'instagram-default',
      platform: 'instagram',
      label: 'Instagram',
      url: 'https://www.instagram.com/mundo_ire/',
    },
  ],
  updatedAt: null,
};

export function sanitizeWhatsappDigits(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

export function isValidHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function fetchPublicSiteSettings(): Promise<PublicSiteSettings> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${API_BASE_URL}/public/settings`, {
      signal: controller.signal,
    });
    if (!res.ok) return DEFAULT_SITE_SETTINGS;
    const json = (await res.json()) as { data?: PublicSiteSettings };
    if (!json.data) return DEFAULT_SITE_SETTINGS;
    return {
      whatsappPhone: json.data.whatsappPhone || DEFAULT_SITE_SETTINGS.whatsappPhone,
      contactEmail: json.data.contactEmail || DEFAULT_SITE_SETTINGS.contactEmail,
      socialLinks: Array.isArray(json.data.socialLinks)
        ? json.data.socialLinks
        : DEFAULT_SITE_SETTINGS.socialLinks,
      updatedAt: json.data.updatedAt ?? null,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function fetchAdminSiteSettings(
  accessToken: string,
): Promise<AdminSiteSettings> {
  const res = await fetch(`${API_BASE_URL}/admin/settings`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const json = (await res.json().catch(() => null)) as {
    data?: AdminSiteSettings;
    error?: string;
  } | null;

  if (!res.ok || !json?.data) {
    throw new Error(json?.error ?? 'No se pudo cargar la configuración.');
  }
  return json.data;
}

export async function updatePublicSiteSettings(
  accessToken: string,
  payload: { whatsappPhone: string; contactEmail?: string; socialLinks: SocialLinkItem[] },
): Promise<PublicSiteSettings> {
  const res = await fetch(`${API_BASE_URL}/admin/settings/public`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => null)) as {
    data?: PublicSiteSettings;
    error?: string;
  } | null;

  if (!res.ok || !json?.data) {
    throw new Error(json?.error ?? 'No se pudo guardar la configuración.');
  }
  return json.data;
}

export async function updateGeminiApiKey(
  accessToken: string,
  payload: {
    currentPassword: string;
    geminiApiKey?: string;
    resetToDefault?: boolean;
  },
): Promise<AdminAiKeyStatus> {
  const res = await fetch(`${API_BASE_URL}/admin/settings/ai-key`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => null)) as {
    data?: AdminAiKeyStatus;
    error?: string;
  } | null;

  if (!res.ok || !json?.data) {
    throw new Error(json?.error ?? 'No se pudo actualizar la clave de IA.');
  }
  return json.data;
}

export async function updateExcelColumnMapping(
  accessToken: string,
  mapping: ExcelColumnMapping,
): Promise<ExcelColumnMapping> {
  const res = await fetch(`${API_BASE_URL}/admin/settings/excel-mapping`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(mapping),
  });
  const json = (await res.json().catch(() => null)) as {
    data?: ExcelColumnMapping;
    error?: string;
  } | null;

  if (!res.ok || !json?.data) {
    throw new Error(json?.error ?? 'No se pudieron guardar las columnas de Excel.');
  }
  return json.data;
}

export async function previewExcelGrid(
  accessToken: string,
  file: File,
): Promise<ExcelGridPreview> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE_URL}/admin/catalog/preview-excel-grid`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });
  const json = (await res.json().catch(() => null)) as {
    data?: ExcelGridPreview;
    error?: string;
  } | null;

  if (!res.ok || !json?.data) {
    throw new Error(json?.error ?? 'No se pudo leer el archivo de Excel.');
  }
  return json.data;
}
