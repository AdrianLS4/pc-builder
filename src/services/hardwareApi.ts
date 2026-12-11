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
} from '../../backend/src/hardware/domain/entities';
import type { BuildValidationReport as BackendValidationReport } from '../../backend/src/hardware/domain/ports';
import type {
  BuildAiEvaluation as BackendAiEvaluation,
  ComponentCategory as BackendCategory,
} from '../../backend/src/hardware/domain/value-objects';
import { supabase } from './supabaseClient';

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
      const fullIdentity = `${dto.brand} ${dto.name}`.toUpperCase();
      const isIntelCpu = /\bINTEL\b|\bCORE\b|\bI[3579][-\s]?\d{4}/i.test(fullIdentity);
      const isAmdCpu = !isIntelCpu && /\bAMD\b|\bRYZEN\b/i.test(fullIdentity);

      let resolvedSocket = (specs.socket ?? 'AM5') as SocketType;
      let resolvedSupportedRam = (
        Array.isArray(specs.supportedRam) ? specs.supportedRam : ['DDR5']
      ).filter((r): r is RamType => r === 'DDR4' || r === 'DDR5');

      // Sanitize legacy/misclassified DB rows where an Intel CPU got an AMD socket (e.g. i7-7700 -> AM5) or vice versa
      if (isIntelCpu && String(resolvedSocket).startsWith('AM')) {
        resolvedSocket = /ULTRA\s*[579]|285K|265K|245K|1851/i.test(fullIdentity)
          ? 'LGA1851'
          : /\b(?:I[3579][-\s]?)?1[234]\d{3}|1700/i.test(fullIdentity)
            ? 'LGA1700'
            : /\b(?:I[3579][-\s]?)?1[01]\d{3}|1200/i.test(fullIdentity)
              ? 'LGA1200'
              : 'LGA1151';
        resolvedSupportedRam =
          resolvedSocket === 'LGA1851'
            ? ['DDR5']
            : resolvedSocket === 'LGA1700'
              ? ['DDR4', 'DDR5']
              : ['DDR4'];
      } else if (isAmdCpu && String(resolvedSocket).startsWith('LGA')) {
        resolvedSocket = /AM5|\b[789]\d{3}/i.test(fullIdentity) ? 'AM5' : 'AM4';
        resolvedSupportedRam = resolvedSocket === 'AM5' ? ['DDR5'] : ['DDR4'];
      }

      uiSpecs.socket = resolvedSocket;
      uiSpecs.ramType = (resolvedSupportedRam[0] ?? 'DDR5') as RamType;
      uiSpecs.supportedRam = resolvedSupportedRam;
      uiSpecs.tdpWatts = specs.tdpWatts ?? 65;
      summaryParts.push(`Socket ${uiSpecs.socket}`, `${uiSpecs.tdpWatts}W TDP`);
      break;
    }
    case 'MOTHERBOARD':
      uiSpecs.socket = (specs.socket ?? 'AM5') as SocketType;
      uiSpecs.ramType = (specs.ramStandard ?? 'DDR5') as RamType;
      uiSpecs.ramSlots = specs.ramSlots ?? 4;
      if (typeof specs.maxRamGb === 'number') uiSpecs.maxRamGb = specs.maxRamGb;
      uiSpecs.formFactor = (specs.formFactor === 'E-ATX' ? 'ATX' : (specs.formFactor ?? 'ATX')) as FormFactor;
      uiSpecs.tdpWatts = specs.tdpWatts ?? 35;
      summaryParts.push(`${uiSpecs.socket}`, `${specs.formFactor ?? 'ATX'}`, `${uiSpecs.ramType}`);
      break;
    case 'RAM': {
      const modulesCount = specs.modulesCount ?? 1;
      const capPerModule = specs.capacityPerModuleGb ?? 16;
      uiSpecs.ramType = (specs.standard ?? 'DDR5') as RamType;
      uiSpecs.modulesCount = modulesCount;
      uiSpecs.speedMhz = specs.speedMhz ?? 5200;
      uiSpecs.capacityGB = modulesCount * capPerModule;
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
      if (typeof specs.maxCoolerHeightMm === 'number') {
        uiSpecs.maxCoolerHeightMm = specs.maxCoolerHeightMm;
      }
      summaryParts.push(`Max GPU ${uiSpecs.maxGpuLengthMm}mm`);
      break;
    }
    case 'COOLER':
      uiSpecs.coolerType = specs.isLiquidAio ? 'AIO Liquid 240mm' : 'Air Tower';
      uiSpecs.isLiquidAio = Boolean(specs.isLiquidAio);
      if (typeof specs.heightMm === 'number') uiSpecs.coolerHeightMm = specs.heightMm;
      if (Array.isArray(specs.supportedSockets) && specs.supportedSockets.length > 0) {
        uiSpecs.supportedSockets = [...specs.supportedSockets];
      }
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

const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_BACKEND_API_URL ?? 'http://127.0.0.1:8787/api/v1';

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
    try {
      const response = await fetch(`${API_BASE_URL}/hardware/catalog`);
      if (response.ok) {
        const body = (await response.json()) as { data: BackendHardwareComponent[] };
        if (Array.isArray(body.data) && body.data.length > 0) {
          return body.data.flatMap((item) => {
            try {
              return [mapBackendComponentToUi(item)];
            } catch {
              return [];
            }
          });
        }
      }
    } catch {
      // Fallback directo a lectura de Supabase si el Worker local no está activo
    }

    const { data, error } = await supabase
      .from('hardware_components')
      .select('*')
      .order('price_usd', { ascending: true });

    if (error || !data) {
      throw new Error(error?.message || 'Error al cargar el catálogo desde Supabase.');
    }

    return data.flatMap((row) => {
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
