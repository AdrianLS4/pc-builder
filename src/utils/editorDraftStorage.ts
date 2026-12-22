import type { ArticleFormValues, DetailedSpecItem } from '../components/admin/articleFormSchema';

const DRAFT_PREFIX = 'mundoire_article_draft_v1:';
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

export interface StoredArticleDraft {
  values: ArticleFormValues;
  remoteImages: string[];
  savedAt: number;
}

export interface SuggestedSpecsPayload {
  highlights?: string[];
  detailedSpecs?: DetailedSpecItem[];
  technicalFields?: Record<string, unknown>;
}

export function getArticleDraftKey(articleId: string | null | undefined): string {
  return `${DRAFT_PREFIX}${articleId || 'new'}`;
}

/**
 * Fusiona filas sugeridas por IA con las ya cargadas por el usuario:
 * - Nunca borra filas que el usuario ya escribió.
 * - Si una fila ya existe con valor vacío, la completa.
 * - Solo agrega al final las características nuevas que no estén repetidas.
 */
export function mergeDetailedSpecs(
  existing: readonly DetailedSpecItem[],
  incoming: readonly DetailedSpecItem[],
): DetailedSpecItem[] {
  const result = existing.map((item) => ({
    label: item.label.trim(),
    value: item.value.trim(),
  }));

  const indexByLower = new Map<string, number>();
  result.forEach((item, idx) => {
    if (item.label) indexByLower.set(item.label.toLowerCase(), idx);
  });

  for (const row of incoming) {
    const label = row.label.trim();
    const value = row.value.trim();
    if (!label || !value) continue;
    const key = label.toLowerCase();
    const existingIdx = indexByLower.get(key);
    if (existingIdx !== undefined) {
      if (!result[existingIdx].value) {
        result[existingIdx] = { label: result[existingIdx].label, value };
      }
    } else if (result.length < 24) {
      indexByLower.set(key, result.length);
      result.push({ label, value });
    }
  }

  return result;
}

export function saveArticleDraft(
  articleId: string | null | undefined,
  values: ArticleFormValues,
  remoteImages: string[],
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const cleanImages = remoteImages.filter(
      (url) => typeof url === 'string' && url.trim().length > 0 && !url.startsWith('blob:'),
    );
    const payload: StoredArticleDraft = {
      values: { ...values, images: cleanImages },
      remoteImages: cleanImages,
      savedAt: Date.now(),
    };
    window.localStorage.setItem(getArticleDraftKey(articleId), JSON.stringify(payload));
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

export function loadArticleDraft(
  articleId: string | null | undefined,
): StoredArticleDraft | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(getArticleDraftKey(articleId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredArticleDraft;
    if (!parsed?.values || typeof parsed.savedAt !== 'number') return null;
    if (Date.now() - parsed.savedAt > DRAFT_TTL_MS) {
      window.localStorage.removeItem(getArticleDraftKey(articleId));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearArticleDraft(articleId: string | null | undefined): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(getArticleDraftKey(articleId));
  } catch {}
}

/**
 * Mantiene en memoria las promesas activas de "Completar con IA" por artículo,
 * para que si el usuario vuelve atrás y reingresa, se reconecte a la misma tarea sin perderla.
 */
const inFlightSpecTasks = new Map<string, Promise<SuggestedSpecsPayload>>();

export function getInFlightSpecTask(
  articleId: string | null | undefined,
): Promise<SuggestedSpecsPayload> | undefined {
  return inFlightSpecTasks.get(getArticleDraftKey(articleId));
}

export function registerInFlightSpecTask(
  articleId: string | null | undefined,
  promise: Promise<SuggestedSpecsPayload>,
): void {
  const key = getArticleDraftKey(articleId);
  inFlightSpecTasks.set(key, promise);
  promise.finally(() => {
    if (inFlightSpecTasks.get(key) === promise) {
      inFlightSpecTasks.delete(key);
    }
  });
}
