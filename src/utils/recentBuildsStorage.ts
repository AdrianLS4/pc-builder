import { BuildConfiguration } from '../types/pcBuilder';
import { AiBuildEvaluation } from '../types/pcBuilder';

export interface RecentBuildItem {
  shareCode: string;
  name: string;
  totalPriceUsd: number;
  itemCount: number;
  createdAt: string;
  timestamp: number;
}

export interface DraftBuildState {
  build: BuildConfiguration;
  buildName: string;
  includeAssemblyService: boolean;
  sharedCode: string | null;
  sharedAiEvaluation: AiBuildEvaluation | null;
  targetBudgetUsd?: number | null;
  summaryOrigin?: 'wizard' | 'builder';
  savedAt: number;
}

const DRAFT_STORAGE_KEY = 'pcbuilder_draft_state_v1';
const RECENT_BUILDS_KEY = 'pcbuilder_recent_builds_v1';

export const recentBuildsStorage = {
  /**
   * Guarda el estado actual en edición para que al recargar la página (F5)
   * no se pierda el progreso del ensamble ni el análisis.
   */
  saveDraft(state: {
    build: BuildConfiguration;
    buildName: string;
    includeAssemblyService: boolean;
    sharedCode?: string | null;
    sharedAiEvaluation?: AiBuildEvaluation | null;
    targetBudgetUsd?: number | null;
    summaryOrigin?: 'wizard' | 'builder';
  }): void {
    if (typeof window === 'undefined') return;
    try {
      const payload: DraftBuildState = {
        build: state.build,
        buildName: state.buildName,
        includeAssemblyService: state.includeAssemblyService,
        sharedCode: state.sharedCode ?? null,
        sharedAiEvaluation: state.sharedAiEvaluation ?? null,
        targetBudgetUsd: state.targetBudgetUsd ?? null,
        ...(state.summaryOrigin ? { summaryOrigin: state.summaryOrigin } : {}),
        savedAt: Date.now(),
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignorar si localStorage está desactivado
    }
  },

  /**
   * Recupera el borrador activo al recargar la aplicación.
   */
  getDraft(): DraftBuildState | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as DraftBuildState;
      const hasComponents = Object.values(parsed.build || {}).some(Boolean);
      if (!hasComponents && !parsed.sharedCode) return null;
      return parsed;
    } catch {
      return null;
    }
  },

  clearDraft(): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {}
  },

  /**
   * Registra un ensamble compartido en el historial local del usuario.
   */
  recordBuild(item: {
    shareCode: string;
    name: string;
    totalPriceUsd: number;
    itemCount: number;
    createdAt?: string;
  }): void {
    if (typeof window === 'undefined' || !item.shareCode) return;
    try {
      const existing = this.getAllRecent();
      const now = Date.now();
      const updatedList: RecentBuildItem[] = [
        {
          shareCode: item.shareCode,
          name: item.name || 'Mi Ensamble Personalizado',
          totalPriceUsd: item.totalPriceUsd,
          itemCount: item.itemCount,
          createdAt: item.createdAt || new Date(now).toISOString(),
          timestamp: now,
        },
        ...existing.filter((b) => b.shareCode !== item.shareCode),
      ].slice(0, 30);

      localStorage.setItem(RECENT_BUILDS_KEY, JSON.stringify(updatedList));
    } catch {}
  },

  getAllRecent(): RecentBuildItem[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(RECENT_BUILDS_KEY);
      if (!raw) return [];
      return JSON.parse(raw) as RecentBuildItem[];
    } catch {
      return [];
    }
  },

  /**
   * Filtra únicamente los ensambles generados en las últimas N horas (default: 5 horas).
   */
  getWithinHours(hours = 5): RecentBuildItem[] {
    const list = this.getAllRecent();
    const cutoff = Date.now() - hours * 60 * 60 * 1000;
    return list.filter((b) => b.timestamp >= cutoff);
  },
};
