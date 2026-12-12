import type {
  AiBuildEvaluation,
  BuildConfiguration,
  CompatibilityIssue,
  CompatibilityReport,
  ComponentCategory,
  ComponentItem,
  FormFactor,
  RamType,
  SocketType,
} from '../types/pcBuilder';
import type {
  HardwareComponent as BackendHardwareComponent,
  PCBuild as BackendPCBuild,
  SharedBuild as BackendSharedBuild,
} from '../../BACKEND/src/hardware/domain/entities';
import type { BuildValidationReport as BackendValidationReport } from '../../BACKEND/src/hardware/domain/ports';
import type {
  BuildAiEvaluation as BackendAiEvaluation,
  ComponentCategory as BackendCategory,
} from '../../BACKEND/src/hardware/domain/value-objects';
import { supabase } from './supabaseClient';
import { API_BASE_URL } from './apiConfig';
import { getGraphicsCapability } from '../../BACKEND/src/hardware/domain/graphics-capability';

const CATEGORY_TO_FRONTEND: Record<BackendCategory, ComponentCategory> = {
  CPU: 'cpu',
  MOTHERBOARD: 'motherboard',
  RAM: 'ram',
  GPU: 'gpu',
  STORAGE: 'storage',
  PSU: 'psu',
  CASE: 'case',
  COOLER: 'cooler',
};

const CATEGORY_DEFAULT_ICON: Record<ComponentCategory, string> = {
  cpu: 'Cpu',
  motherboard: 'CircuitBoard',
  gpu: 'MonitorPlay',
  ram: 'MemoryStick',
  storage: 'HardDrive',
  cooler: 'Fan',
  psu: 'Zap',
  case: 'Box',
};

/**
 * Anti-Corruption Layer (ACL): Maps Backend Domain Entity -> Frontend UI ViewModel
 */
export function mapBackendComponentToUi(dto: BackendHardwareComponent): ComponentItem {
  const category = CATEGORY_TO_FRONTEND[dto.specs.category];
  const { specs } = dto;

  const uiSpecs: ComponentItem['specs'] = {};
  const summaryParts: string[] = [];

  switch (specs.category) {
    case 'CPU': {
      uiSpecs.hasIntegratedGraphics = getGraphicsCapability(dto.name, specs.hasIntegratedGraphics) === 'integrated';
      const supportedRam = Array.isArray(specs.supportedRam) ? specs.supportedRam : ['DDR5'];
      uiSpecs.socket = (specs.socket ?? 'AM5') as SocketType;
      uiSpecs.ramType = (supportedRam[0] ?? 'DDR5') as RamType;
      uiSpecs.supportedRam = supportedRam.filter(
        (ram): ram is RamType => ram === 'DDR4' || ram === 'DDR5',
      );
      uiSpecs.tdpWatts = specs.tdpWatts ?? 65;
      summaryParts.push(`Socket ${uiSpecs.socket}`, `${uiSpecs.tdpWatts}W TDP`);
      break;
    }
    case 'MOTHERBOARD':
      uiSpecs.socket = (specs.socket ?? 'AM5') as SocketType;
      uiSpecs.ramType = (specs.ramStandard ?? 'DDR5') as RamType;
      uiSpecs.ramSlots = specs.ramSlots ?? 4;
      uiSpecs.maxRamGb = specs.maxRamGb;
      uiSpecs.formFactor = (specs.formFactor === 'E-ATX' ? 'ATX' : (specs.formFactor ?? 'ATX')) as FormFactor;
      uiSpecs.tdpWatts = specs.tdpWatts ?? 35;
      summaryParts.push(`${uiSpecs.socket}`, `${specs.formFactor ?? 'ATX'}`, `${uiSpecs.ramType}`);
      break;
    case 'RAM': {
      const modulesCount = specs.modulesCount ?? 1;
      const capPerModule = specs.capacityPerModuleGb ?? 16;
      uiSpecs.ramType = (specs.standard ?? 'DDR5') as RamType;
      uiSpecs.speedMhz = specs.speedMhz ?? 5200;
      uiSpecs.capacityGB = modulesCount * capPerModule;
      uiSpecs.modulesCount = modulesCount;
      uiSpecs.tdpWatts = specs.tdpWatts ?? 10;
      summaryParts.push(
        `${modulesCount}x${capPerModule}GB ${uiSpecs.ramType}-${uiSpecs.speedMhz}`,
      );
      break;
    }
    case 'GPU':
      uiSpecs.vramGB = specs.vramGb ?? 8;
      uiSpecs.tdpWatts = specs.tdpWatts ?? 180;
      uiSpecs.gpuLengthMm = specs.lengthMm ?? 260;
      uiSpecs.recommendedPsuWatts = specs.recommendedPsuWatts ?? 600;
      summaryParts.push(`${uiSpecs.vramGB}GB VRAM`, `${uiSpecs.gpuLengthMm}mm`, `${uiSpecs.tdpWatts}W`);
      break;
    case 'STORAGE':
      uiSpecs.capacityGB = specs.capacityGb ?? 512;
      uiSpecs.storageType = specs.interfaceType === 'SATA_3' ? 'SATA SSD' : 'NVMe M.2';
      uiSpecs.tdpWatts = specs.tdpWatts ?? 6;
      summaryParts.push(`${uiSpecs.capacityGB}GB`, uiSpecs.storageType);
      break;
    case 'PSU':
      uiSpecs.wattage = specs.wattage ?? 650;
      uiSpecs.efficiencyRating = specs.efficiencyRating ?? '80+ Bronze';
      summaryParts.push(`${uiSpecs.wattage}W`, uiSpecs.efficiencyRating);
      break;
    case 'CASE': {
      const rawForms = Array.isArray(specs.supportedFormFactors)
        ? specs.supportedFormFactors
        : ['ATX', 'Micro-ATX', 'Mini-ITX'];
      uiSpecs.supportedFormFactors = rawForms.filter(
        (f): f is FormFactor => f === 'ATX' || f === 'Micro-ATX' || f === 'Mini-ITX',
      );
      uiSpecs.maxGpuLengthMm = specs.maxGpuLengthMm ?? 360;
      uiSpecs.maxCoolerHeightMm = specs.maxCoolerHeightMm;
      summaryParts.push(`Max GPU ${uiSpecs.maxGpuLengthMm}mm`);
      break;
    }
    case 'COOLER':
      uiSpecs.coolerType = specs.isLiquidAio ? 'AIO Liquid 240mm' : 'Air Tower';
      uiSpecs.isLiquidAio = specs.isLiquidAio;
      uiSpecs.coolerHeightMm = specs.heightMm;
      uiSpecs.supportedSockets = [...specs.supportedSockets];
      uiSpecs.tdpWatts = specs.tdpWatts ?? 10;
      summaryParts.push(
        specs.isLiquidAio ? 'Refrigeración Líquida AIO' : `Torre ${specs.heightMm ?? 155}mm`,
        `Soporta hasta ${specs.maxTdpCapacityWatts ?? 180}W`,
      );
      break;
  }

  return {
    id: dto.id,
    name: dto.name,
    category,
    brand: dto.brand,
    priceUSD: dto.priceUsd,
    imageIcon: CATEGORY_DEFAULT_ICON[category],
    specs: uiSpecs,
    description: summaryParts.join(' • '),
    ...(dto.imageUrl ? { stillImage: dto.imageUrl } : {}),
  };
}

export function mapBackendValidationToUi(report: BackendValidationReport): CompatibilityReport {
  const issues: CompatibilityIssue[] = report.issues.map((issue, idx) => ({
    id: `${issue.code}-${idx}`,
    severity: issue.severity === 'ERROR' ? 'error' : 'warning',
    title: issue.code,
    message: issue.message,
    affectedComponents: issue.affectedCategories.map((c) => CATEGORY_TO_FRONTEND[c]),
  }));

  const hasErrors = issues.some((i) => i.severity === 'error');
  const hasWarnings = issues.some((i) => i.severity === 'warning');

  return {
    isCompatible: report.isCompatible,
    hasErrors,
    hasWarnings,
    estimatedWattage: report.power.baseTdpWatts,
    issues,
  };
}

export function mapBackendBuildToUi(build: BackendPCBuild): BuildConfiguration {
  return {
    cpu: build.cpu ? mapBackendComponentToUi(build.cpu) : null,
    motherboard: build.motherboard ? mapBackendComponentToUi(build.motherboard) : null,
    gpu: build.gpu ? mapBackendComponentToUi(build.gpu) : null,
    ram: build.ram?.[0] ? mapBackendComponentToUi(build.ram[0]) : null,
    storage: build.storage?.[0] ? mapBackendComponentToUi(build.storage[0]) : null,
    cooler: build.cooler ? mapBackendComponentToUi(build.cooler) : null,
    psu: build.psu ? mapBackendComponentToUi(build.psu) : null,
    case: build.pcCase ? mapBackendComponentToUi(build.pcCase) : null,
  };
}

export function mapBackendAiEvaluationToUi(dto: BackendAiEvaluation): AiBuildEvaluation {
  const parael10 =
    dto.parael10 && typeof dto.parael10.recomendacion === 'string'
      ? {
          necesario: Boolean(dto.parael10.necesario),
          recomendacion: dto.parael10.recomendacion,
        }
      : undefined;

  return {
    scoreOutOf10: dto.scoreOutOf10,
    tierLabel: dto.tierLabel,
    verdictSummary: dto.verdictSummary,
    gamingAndWorkloads: [...dto.gamingAndWorkloads],
    bottleneckAnalysis: dto.bottleneckAnalysis,
    upgradeEase: dto.upgradeEase,
    ...(parael10 ? { parael10 } : {}),
    catalogRecommendations: dto.catalogRecommendations.map((rec) => ({
      category: CATEGORY_TO_FRONTEND[rec.category],
      recommendedComponentId: rec.recommendedComponentId,
      recommendedComponentName: rec.recommendedComponentName,
      priceUsd: rec.priceUsd,
      reason: rec.reason,
    })),
  };
}

export interface BuildSelectionOptions {
  name?: string;
  includeAssemblyService?: boolean;
  targetBudgetUsd?: number | null;
}

export function mapUiBuildToSelectionPayload(
  build: BuildConfiguration,
  options?: BuildSelectionOptions,
) {
  return {
    name: options?.name ?? 'Mi Ensamble Personalizado',
    includeAssemblyService: options?.includeAssemblyService ?? false,
    ...(typeof options?.targetBudgetUsd === 'number' && options.targetBudgetUsd > 0
      ? { targetBudgetUsd: options.targetBudgetUsd }
      : {}),
    ...(build.cpu ? { cpuId: build.cpu.id } : {}),
    ...(build.motherboard ? { motherboardId: build.motherboard.id } : {}),
    ...(build.ram ? { ramIds: [build.ram.id] } : {}),
    ...(build.gpu ? { gpuId: build.gpu.id } : {}),
    ...(build.storage ? { storageIds: [build.storage.id] } : {}),
    ...(build.psu ? { psuId: build.psu.id } : {}),
    ...(build.case ? { caseId: build.case.id } : {}),
    ...(build.cooler ? { coolerId: build.cooler.id } : {}),
  };
}

export function mapUiBuildToUpdatePayload(
  build: BuildConfiguration,
  options?: BuildSelectionOptions,
) {
  return {
    ...(options?.name !== undefined ? { name: options.name } : {}),
    ...(options?.includeAssemblyService !== undefined
      ? { includeAssemblyService: options.includeAssemblyService }
      : {}),
    ...(options?.targetBudgetUsd !== undefined
      ? { targetBudgetUsd: options.targetBudgetUsd }
      : {}),
    cpuId: build.cpu?.id ?? null,
    motherboardId: build.motherboard?.id ?? null,
    ramIds: build.ram ? [build.ram.id] : [],
    gpuId: build.gpu?.id ?? null,
    storageIds: build.storage ? [build.storage.id] : [],
    psuId: build.psu?.id ?? null,
    caseId: build.case?.id ?? null,
    coolerId: build.cooler?.id ?? null,
  };
}

export interface WizardTitleItem {
  id: string;
  badge_superior: string;
  titulo_principal: string;
  subtitulo_gancho: string;
  rendimiento_objetivo?: string;
  explicacion_ia?: string;
}

export const hardwareApiClient = {
  async fetchCatalog(): Promise<ComponentItem[]> {
    let backendError: Error | null = null;
    try {
      const response = await fetch(`${API_BASE_URL}/hardware/catalog`);
      if (!response.ok) throw new Error(`Worker HTTP ${response.status}`);
      if (!response.headers.get('content-type')?.includes('application/json')) {
        throw new Error('La ruta del catálogo devolvió HTML en vez de JSON; revisá el proxy del Worker.');
      }
      const body = (await response.json()) as { data?: BackendHardwareComponent[] };
      if (!Array.isArray(body.data)) throw new Error('Respuesta del catálogo sin data[].');
      const mapped = body.data.flatMap((item) => {
        try {
          return [mapBackendComponentToUi(item)];
        } catch {
          return [];
        }
      });
      if (mapped.length === 0) throw new Error('El Worker devolvió un catálogo vacío o inválido.');
      return mapped;
    } catch (error) {
      backendError = error instanceof Error ? error : new Error(String(error));
      // Fallback directo a lectura de Supabase si el Worker local no está activo
    }

    const { data, error } = await supabase
      .from('hardware_components')
      .select('*')
      .order('price_usd', { ascending: true });

    if (error || !data) {
      throw new Error(`${backendError?.message ?? 'Worker no disponible'}. Supabase: ${error?.message ?? 'sin respuesta'}.`);
    }

    const mapped = data.flatMap((row) => {
      try {
        const entity: BackendHardwareComponent = {
          id: String(row.id),
          sku: String(row.sku),
          name: String(row.name),
          brand: String(row.brand),
          priceUsd: Number(row.price_usd),
          stock: Number(row.stock ?? 10),
          ...(row.image_url ? { imageUrl: String(row.image_url) } : {}),
          specs: row.specs as BackendHardwareComponent['specs'],
        };
        return [mapBackendComponentToUi(entity)];
      } catch {
        return [];
      }
    });
    if (mapped.length === 0) {
      throw new Error(`${backendError?.message ?? 'Worker no disponible'}. Supabase no devolvió componentes válidos.`);
    }
    return mapped;
  },

  async validateBuild(build: BuildConfiguration): Promise<CompatibilityReport> {
    const response = await fetch(`${API_BASE_URL}/hardware/builds/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapUiBuildToSelectionPayload(build)),
    });
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al validar ensamble.`);
    }
    const body = (await response.json()) as {
      data: { build: BackendPCBuild; validation: BackendValidationReport };
    };
    return mapBackendValidationToUi(body.data.validation);
  },

  async shareBuild(
    build: BuildConfiguration,
    options?: BuildSelectionOptions,
  ): Promise<{
    shareCode: string;
    validation: CompatibilityReport;
    aiEvaluation?: AiBuildEvaluation;
    name?: string;
    includeAssemblyService?: boolean;
    targetBudgetUsd?: number | null;
    totalPriceUsd?: number;
  }> {
    const response = await fetch(`${API_BASE_URL}/hardware/builds/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapUiBuildToSelectionPayload(build, options)),
    });
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al compartir ensamble.`);
    }
    const body = (await response.json()) as {
      data: { sharedBuild: BackendSharedBuild; validation: BackendValidationReport };
    };
    const aiEvaluation = body.data.sharedBuild.aiEvaluation
      ? mapBackendAiEvaluationToUi(body.data.sharedBuild.aiEvaluation)
      : undefined;
    return {
      shareCode: body.data.sharedBuild.shareCode,
      validation: mapBackendValidationToUi(body.data.validation),
      name: body.data.sharedBuild.build.name,
      includeAssemblyService: body.data.sharedBuild.build.includeAssemblyService,
      targetBudgetUsd: body.data.sharedBuild.build.targetBudgetUsd ?? null,
      totalPriceUsd: body.data.sharedBuild.totalPriceUsd,
      ...(aiEvaluation ? { aiEvaluation } : {}),
    };
  },

  async fetchSharedBuild(shareCode: string): Promise<{
    build: BuildConfiguration;
    aiEvaluation?: AiBuildEvaluation;
    name?: string;
    includeAssemblyService?: boolean;
    priceBuildEnsamble?: number | null;
    targetBudgetUsd?: number | null;
    totalPriceUsd?: number;
  }> {
    const response = await fetch(`${API_BASE_URL}/hardware/builds/${encodeURIComponent(shareCode)}`);
    if (!response.ok) {
      throw new Error(`No se encontró el ensamble compartido (${shareCode}).`);
    }
    const body = (await response.json()) as { data: BackendSharedBuild };
    const aiEvaluation = body.data.aiEvaluation
      ? mapBackendAiEvaluationToUi(body.data.aiEvaluation)
      : undefined;
    return {
      build: mapBackendBuildToUi(body.data.build),
      name: body.data.build.name,
      includeAssemblyService:
        body.data.build.includeAssemblyService ??
        (body.data.priceBuildEnsamble != null && Number(body.data.priceBuildEnsamble) > 0),
      priceBuildEnsamble: body.data.priceBuildEnsamble,
      targetBudgetUsd: body.data.build.targetBudgetUsd ?? null,
      totalPriceUsd: body.data.totalPriceUsd,
      ...(aiEvaluation ? { aiEvaluation } : {}),
    };
  },

  async updateSharedBuild(
    shareCode: string,
    updates: {
      name?: string;
      priceBuildEnsamble?: number | null;
      includeAssemblyService?: boolean;
      targetBudgetUsd?: number | null;
      build?: BuildConfiguration;
      cpuId?: string | null;
      motherboardId?: string | null;
      ramIds?: string[];
      gpuId?: string | null;
      storageIds?: string[];
      psuId?: string | null;
      caseId?: string | null;
      coolerId?: string | null;
    },
  ): Promise<{
    build: BuildConfiguration;
    aiEvaluation?: AiBuildEvaluation;
    name?: string;
    includeAssemblyService?: boolean;
    priceBuildEnsamble?: number | null;
    targetBudgetUsd?: number | null;
    totalPriceUsd?: number;
  }> {
    const payload: Record<string, unknown> = {
      ...(updates.build
        ? mapUiBuildToUpdatePayload(updates.build, {
            name: updates.name,
            includeAssemblyService: updates.includeAssemblyService,
            targetBudgetUsd: updates.targetBudgetUsd,
          })
        : {}),
      ...updates,
    };
    delete payload.build;

    const response = await fetch(`${API_BASE_URL}/hardware/builds/${encodeURIComponent(shareCode)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al actualizar ensamble.`);
    }
    const body = (await response.json()) as { data: BackendSharedBuild };
    const aiEvaluation = body.data.aiEvaluation
      ? mapBackendAiEvaluationToUi(body.data.aiEvaluation)
      : undefined;
    return {
      build: mapBackendBuildToUi(body.data.build),
      name: body.data.build.name,
      includeAssemblyService: body.data.build.includeAssemblyService,
      priceBuildEnsamble: body.data.priceBuildEnsamble,
      targetBudgetUsd: body.data.build.targetBudgetUsd ?? null,
      totalPriceUsd: body.data.totalPriceUsd,
      ...(aiEvaluation ? { aiEvaluation } : {}),
    };
  },

  async evaluateBuildWithAi(
    build: BuildConfiguration,
    options?: BuildSelectionOptions,
  ): Promise<AiBuildEvaluation> {
    const response = await fetch(`${API_BASE_URL}/hardware/builds/evaluate-ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapUiBuildToSelectionPayload(build, options)),
    });
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al evaluar ensamble con IA.`);
    }
    const body = (await response.json()) as {
      data: {
        build: BackendPCBuild;
        validation: BackendValidationReport;
        aiEvaluation: BackendAiEvaluation;
      };
    };
    return mapBackendAiEvaluationToUi(body.data.aiEvaluation);
  },

  async generateWizardTitles(
    builds: Array<{
      id: string;
      tier?: 'budget' | 'balanced' | 'formula1';
      cpu?: string;
      motherboard?: string;
      gpu?: string;
      ram?: string;
      storage?: string;
      psu?: string;
      cooler?: string;
      pcCase?: string;
      priceUsd: number;
    }>,
    userAnswers?: {
      primaryUsage: string;
      budgetMaxUsd: number;
      specificWorkloads: string[];
      sizePreference: string;
      cpuBrandPreference: string;
      assemblyService: boolean;
    },
  ): Promise<WizardTitleItem[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/hardware/wizard/titles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(userAnswers ? { userAnswers } : {}),
          builds,
        }),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const json = (await response.json()) as {
        data: WizardTitleItem[];
      };
      return json.data;
    } catch {
      return [];
    }
  },
};

export const hardwareApi = hardwareApiClient;
