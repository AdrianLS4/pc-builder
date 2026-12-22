import type {
  BuildAiEvaluation,
  ComponentCategory,
  CompatibilityIssue,
  PowerBreakdown,
} from './value-objects.ts';
import type { HardwareComponent, PCBuild, SharedBuild } from './entities.ts';

export interface CatalogFilter {
  readonly category?: ComponentCategory;
  readonly brand?: string;
  readonly minPriceUsd?: number;
  readonly maxPriceUsd?: number;
  readonly inStockOnly?: boolean;
  readonly includePeripherals?: boolean;
}

export interface RawSpreadsheetRow {
  readonly rowNumber: number;
  readonly rawData: Record<string, string | number | boolean | null>;
}

export interface BuildValidationReport {
  readonly isCompatible: boolean;
  readonly issues: readonly CompatibilityIssue[];
  readonly power: PowerBreakdown;
  readonly totalPriceUsd: number;
}

/**
 * Outbound Port: Persistence (Implemented by Supabase in Infrastructure)
 */
export interface HardwareRepositoryPort {
  findCatalog(filter?: CatalogFilter): Promise<readonly HardwareComponent[]>;
  findByIds(ids: readonly string[]): Promise<readonly HardwareComponent[]>;
  upsertManyComponents(components: readonly HardwareComponent[]): Promise<{ upsertedCount: number }>;
  saveSharedBuild(sharedBuild: SharedBuild): Promise<SharedBuild>;
  updateSharedBuild(
    shareCode: string,
    updates: {
      name?: string;
      build?: PCBuild;
      priceBuildEnsamble?: number | null;
      includeAssemblyService?: boolean;
      totalPriceUsd?: number;
      isCompatible?: boolean;
      aiEvaluation?: BuildAiEvaluation;
    },
  ): Promise<SharedBuild | null>;
  findSharedBuildByCode(shareCode: string): Promise<SharedBuild | null>;
  updateComponentImage(idOrSku: string, imageUrl: string): Promise<boolean>;
  createComponent(component: Omit<HardwareComponent, 'id'>): Promise<HardwareComponent>;
  updateComponent(
    idOrSku: string,
    updates: Partial<Omit<HardwareComponent, 'id'>>,
  ): Promise<HardwareComponent | null>;
  deleteComponent(idOrSku: string): Promise<boolean>;
}

export interface ExtractedCatalogItem {
  readonly rowNumber: number;
  readonly categoryHeader: string;
  readonly description: string;
  readonly brand?: string | null;
  readonly priceUsd: number;
  readonly imageUrl?: string | null;
  readonly rawData: Record<string, unknown>;
}

export interface ExtractedCatalogSection {
  readonly categoryHeader: string;
  readonly items: readonly ExtractedCatalogItem[];
}

export interface CatalogExtractionResult {
  readonly totalRowsScanned: number;
  readonly sections: readonly ExtractedCatalogSection[];
  readonly items: readonly ExtractedCatalogItem[];
  readonly unrecognizedRowsCount: number;
}

export interface ExcelColumnMapping {
  readonly mode: 'auto' | 'manual';
  readonly nameCol: string;
  readonly skuCol?: string;
  readonly brandCol?: string;
  readonly priceCol: string;
  readonly imageCol?: string;
}

export interface ExcelCatalogExtractorPort {
  extractFromBuffer(
    buffer: ArrayBuffer | Uint8Array,
    mapping?: ExcelColumnMapping,
  ): Promise<CatalogExtractionResult>;
}

/**
 * Outbound Port: Spreadsheet Reader (Implemented by in-memory SheetJS/Excel parser)
 */
export interface SpreadsheetParserPort {
  parseBuffer(buffer: ArrayBuffer): Promise<readonly RawSpreadsheetRow[]>;
}

/**
 * Outbound Port: AI Hardware Spec Extractor (Implemented by Gemini/OpenAI in Infrastructure)
 */
export interface AiHardwareExtractorPort {
  extractComponentsFromRows(
    rows: readonly RawSpreadsheetRow[],
  ): Promise<readonly HardwareComponent[]>;
  extractComponentsFromCatalogItems(
    items: readonly ExtractedCatalogItem[],
  ): Promise<readonly HardwareComponent[]>;
}

export interface WizardUserAnswersInput {
  readonly primaryUsage: string;
  readonly budgetMaxUsd: number;
  readonly specificWorkloads: readonly string[];
  readonly sizePreference: string;
  readonly cpuBrandPreference: string;
  readonly assemblyService: boolean;
}

export interface BuildMarketingInputItem {
  readonly id: string;
  readonly tier?: 'budget' | 'balanced' | 'formula1';
  readonly cpu?: string;
  readonly motherboard?: string;
  readonly gpu?: string;
  readonly ram?: string;
  readonly storage?: string;
  readonly psu?: string;
  readonly cooler?: string;
  readonly pcCase?: string;
  readonly priceUsd: number;
}

export interface BuildMarketingCopyItem {
  readonly id: string;
  readonly badge_superior: string;
  readonly titulo_principal: string;
  readonly subtitulo_gancho: string;
  readonly rendimiento_objetivo?: string;
  readonly explicacion_ia?: string;
}

/**
 * Outbound Port: AI Final Build Evaluator & Catalog Recommender
 */
export interface AiBuildEvaluatorPort {
  evaluateCompleteBuild(params: {
    readonly build: PCBuild;
    readonly validation: BuildValidationReport;
    readonly availableCatalog: readonly HardwareComponent[];
    readonly targetBudgetUsd?: number | null;
  }): Promise<BuildAiEvaluation>;
  generateMarketingTitles(
    builds: readonly BuildMarketingInputItem[],
    userAnswers?: WizardUserAnswersInput,
  ): Promise<readonly BuildMarketingCopyItem[]>;
}

/**
 * Inbound/Domain Port: Compatibility Rule Contract ("Ángel de la Guarda")
 */
export interface CompatibilityRule {
  readonly ruleName: string;
  evaluate(build: PCBuild): readonly CompatibilityIssue[];
}
