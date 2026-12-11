import { BuildConfiguration } from '../../types/pcBuilder';

export type PrimaryUsage = 'gaming' | 'work' | 'content_creation' | 'coding_ai';

export type SizePreference = 'standard' | 'compact' | 'full_tower';
export type CpuBrandPreference = 'any' | 'amd' | 'intel';

export interface WizardAnswers {
  primaryUsage: PrimaryUsage;
  budgetMaxUsd: number;
  specificWorkloads: string[];
  sizePreference: SizePreference;
  cpuBrandPreference: CpuBrandPreference;
  assemblyService: boolean;
}

export type ProposalTier = 'budget' | 'balanced' | 'formula1';

export interface WizardBuildProposal {
  id: string;
  tier: ProposalTier;
  tierLabel: string;
  title: string;
  subtitle: string;
  badge?: string;
  totalPriceUsd: number;
  performanceTarget: string;
  highlights: string[];
  build: BuildConfiguration;
  aiExplanation: string;
}

/**
 * Enchufe tipado para recursos multimedia del Wizard.
 * Permite conectar tanto iconos animados de Flaticon (WebM / MP4 / GIF / JSON)
 * como imágenes estáticas generadas con Banana o assets locales.
 */
export interface WizardMediaSlot {
  /** URL principal del asset (ej. /assets/wizard/... o URL CDN de Flaticon) */
  src: string;
  /** Formato del recurso para renderizado inteligente sin CSS extra */
  kind: 'image' | 'animated-video';
  /** Poster o imagen de respaldo si el recurso principal aún no existe */
  fallbackSrc?: string;
  /** Texto alternativo accesible */
  alt: string;
}

export interface WizardMediaAssets {
  /** Paso 1: Iconos animados de Flaticon por uso principal */
  primaryUsageIcons: Record<PrimaryUsage, WizardMediaSlot>;
  /** Paso 3: Imágenes ilustrativas (listas para Banana) por tarea específica */
  workloadImages: Record<string, WizardMediaSlot>;
  /** Paso 4: Imágenes de gabinete para el fondo con degradado al seleccionar */
  caseSizeBackgrounds: Record<SizePreference, WizardMediaSlot>;
  /** Paso 5: Logos / imágenes oficiales de marca de procesador */
  cpuBrandLogos: Record<CpuBrandPreference, WizardMediaSlot>;
  /** Paso 6: Iconos animados de Flaticon para modalidad de entrega */
  deliveryIcons: {
    assembled: WizardMediaSlot;
    diyBoxed: WizardMediaSlot;
  };
  /** Badges de Tier en resultados (reemplazo de emojis por iconos Flaticon) */
  tierIcons: Record<ProposalTier, WizardMediaSlot>;
}