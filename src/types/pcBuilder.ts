export type ComponentCategory =
  | 'cpu'
  | 'motherboard'
  | 'gpu'
  | 'ram'
  | 'storage'
  | 'cooler'
  | 'psu'
  | 'case';

export type SocketType = 'LGA1851' | 'LGA1700' | 'AM5' | 'AM4' | 'LGA1200' | 'LGA1151';
export type RamType = 'DDR4' | 'DDR5';
export type FormFactor = 'ATX' | 'Micro-ATX' | 'Mini-ITX';

export interface ComponentItem {
  id: string;
  name: string;
  category: ComponentCategory;
  brand: string;
  priceUSD: number;
  imageIcon: string;
  specs: {
    socket?: SocketType;
    hasIntegratedGraphics?: boolean;
    supportedSockets?: string[];
    ramType?: RamType;
    supportedRam?: RamType[];
    ramSlots?: number;
    maxRamGb?: number;
    modulesCount?: number;
    formFactor?: FormFactor;
    tdpWatts?: number;
    recommendedPsuWatts?: number;
    wattage?: number;
    efficiencyRating?: string;
    vramGB?: number;
    speedMhz?: number;
    capacityGB?: number;
    storageType?: 'NVMe M.2' | 'SATA SSD';
    supportedFormFactors?: FormFactor[];
    coolerType?: 'Air Tower' | 'AIO Liquid 240mm' | 'AIO Liquid 360mm';
    isLiquidAio?: boolean;
    coolerHeightMm?: number;
    maxCoolerHeightMm?: number;
    maxGpuLengthMm?: number;
    gpuLengthMm?: number;
  };
  description: string;
  badge?: string;
  stillImage?: string;
  alternateImage?: string;
}

export interface BuildConfiguration {
  cpu: ComponentItem | null;
  motherboard: ComponentItem | null;
  gpu: ComponentItem | null;
  ram: ComponentItem | null;
  storage: ComponentItem | null;
  cooler: ComponentItem | null;
  psu: ComponentItem | null;
  case: ComponentItem | null;
}

export type CompatibilitySeverity = 'ok' | 'warning' | 'error';

export interface CompatibilityIssue {
  id: string;
  severity: CompatibilitySeverity;
  title: string;
  message: string;
  affectedComponents: ComponentCategory[];
  suggestion?: string;
}

export interface CompatibilityReport {
  isCompatible: boolean;
  hasErrors: boolean;
  hasWarnings: boolean;
  estimatedWattage: number;
  issues: CompatibilityIssue[];
}

export interface AiCatalogRecommendation {
  category: ComponentCategory;
  recommendedComponentId: string;
  recommendedComponentName: string;
  priceUsd: number;
  reason: string;
}

export interface AiParaEl10 {
  necesario: boolean;
  recomendacion: string;
}

export interface AiBuildEvaluation {
  scoreOutOf10: number;
  tierLabel: string;
  verdictSummary: string;
  gamingAndWorkloads: string[];
  bottleneckAnalysis: string;
  upgradeEase: string;
  parael10?: AiParaEl10;
  catalogRecommendations: AiCatalogRecommendation[];
}

export type ActivePage =
  | 'store'
  | 'product'
  | 'home'
  | 'wizard'
  | 'how-it-works'
  | 'builder'
  | 'guide'
  | 'summary'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'cookies'
  | 'login'
  | 'admin'
  | 'settings';
