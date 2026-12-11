export type ComponentCategory =
  | 'CPU'
  | 'MOTHERBOARD'
  | 'RAM'
  | 'GPU'
  | 'STORAGE'
  | 'PSU'
  | 'CASE'
  | 'COOLER';

export type CpuSocket = 'AM4' | 'AM5' | 'LGA1200' | 'LGA1700' | 'LGA1851' | (string & {});

export type RamStandard = 'DDR4' | 'DDR5';

export type MotherboardFormFactor = 'Mini-ITX' | 'Micro-ATX' | 'ATX' | 'E-ATX';

export type StorageInterface = 'NVMe_PCIe_4' | 'NVMe_PCIe_5' | 'SATA_3';

export type Severity = 'ERROR' | 'WARNING';

export interface CompatibilityIssue {
  readonly code: string;
  readonly severity: Severity;
  readonly message: string;
  readonly affectedCategories: readonly ComponentCategory[];
}

export interface PowerBreakdown {
  readonly baseTdpWatts: number;
  readonly recommendedPsuWatts: number;
  readonly currentPsuWatts: number | null;
  readonly headroomPercentage: number | null;
}

export interface CatalogSwapRecommendation {
  readonly category: ComponentCategory;
  readonly recommendedComponentId: string;
  readonly recommendedComponentName: string;
  readonly priceUsd: number;
  readonly reason: string;
}

export interface BuildAiParaEl10 {
  readonly necesario: boolean;
  readonly recomendacion: string;
}

export interface BuildAiEvaluation {
  readonly scoreOutOf10: number;
  readonly tierLabel: string;
  readonly verdictSummary: string;
  readonly gamingAndWorkloads: readonly string[];
  readonly bottleneckAnalysis: string;
  readonly upgradeEase: string;
  readonly parael10?: BuildAiParaEl10;
  readonly catalogRecommendations: readonly CatalogSwapRecommendation[];
}
