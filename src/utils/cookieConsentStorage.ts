export const COOKIE_CONSENT_STORAGE_KEY = 'mundo_ire_cookie_consent_v1';

export interface CookieConsentPreferences {
  necessary: true;
  preferences: boolean;
  analytics: boolean;
  updatedAt: string;
}

export function buildCookieConsent(
  options: { preferences: boolean; analytics: boolean },
  now: Date = new Date(),
): CookieConsentPreferences {
  return {
    necessary: true,
    preferences: Boolean(options.preferences),
    analytics: Boolean(options.analytics),
    updatedAt: now.toISOString(),
  };
}

export function parseCookieConsent(raw: string | null): CookieConsentPreferences | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (typeof parsed.updatedAt !== 'string' || !parsed.updatedAt) return null;

    return {
      necessary: true,
      preferences: Boolean(parsed.preferences),
      analytics: Boolean(parsed.analytics),
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

export function loadCookieConsent(): CookieConsentPreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseCookieConsent(window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveCookieConsent(consent: CookieConsentPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(consent));
  } catch {
    // Ignore storage quota / private-mode restrictions.
  }
}
