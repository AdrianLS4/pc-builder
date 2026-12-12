import {
  BuildConfiguration,
  CompatibilityIssue,
  CompatibilityReport,
  CompatibilitySeverity,
  ComponentCategory,
  ComponentItem,
} from '../types/pcBuilder';
import { CATEGORY_INFO } from '../data/componentsData';
import { cpuNeedsDedicatedGpu } from './builderValidation';
import { getGraphicsCapability } from '../../BACKEND/src/hardware/domain/graphics-capability';

export function calculateEstimatedWattage(build: BuildConfiguration): {
  estimatedWattage: number;
  recommendedPsuWattage: number;
} {
  const cpuTdp = build.cpu?.specs.tdpWatts ?? 65;
  const gpuTdp = build.gpu?.specs.tdpWatts ?? 0;
  const systemOverhead = 75; // Motherboard, RAM, Fans, NVMe SSD

  const estimatedWattage = Math.round(cpuTdp + gpuTdp + systemOverhead);
  const gpuRecommended = build.gpu?.specs.recommendedPsuWatts ?? 450;
  const calculatedRecommended = Math.max(
    gpuRecommended,
    Math.ceil((estimatedWattage * 1.35) / 50) * 50,
  );

  return {
    estimatedWattage,
    recommendedPsuWattage: calculatedRecommended,
  };
}

export function evaluateCompatibility(build: BuildConfiguration): CompatibilityReport {
  const issues: CompatibilityIssue[] = [];
  const { estimatedWattage, recommendedPsuWattage } = calculateEstimatedWattage(build);

  if (cpuNeedsDedicatedGpu(build) && !build.gpu) {
    const graphicsStatus = getGraphicsCapability(build.cpu!.name, build.cpu!.specs.hasIntegratedGraphics);
    issues.push({
      id: 'dedicated-gpu-required',
      severity: 'warning',
      title: graphicsStatus === 'unverified' ? 'Gráficos integrados sin confirmar' : 'Falta una tarjeta gráfica',
      message: graphicsStatus === 'unverified'
        ? `No está confirmado que "${build.cpu!.name}" tenga gráficos integrados. Agregá una tarjeta gráfica para asegurar que el equipo dé imagen.`
        : `El procesador "${build.cpu!.name}" no tiene gráficos integrados. Necesitás agregar una tarjeta gráfica dedicada para obtener imagen.`,
      affectedComponents: ['cpu', 'gpu'],
      suggestion: 'Elegí una tarjeta gráfica compatible antes de cotizar este ensamble.',
    });
  }

  // 1. Socket Check (CPU vs Motherboard)
  if (build.cpu && build.motherboard) {
    const cpuSocket = build.cpu.specs.socket;
    const mbSocket = build.motherboard.specs.socket;

    if (cpuSocket && mbSocket && cpuSocket !== mbSocket) {
      issues.push({
        id: 'socket-mismatch',
        severity: 'error',
        title: 'Incompatibilidad Crítica de Socket',
        message: `El procesador "${build.cpu.name}" requiere socket ${cpuSocket}, pero la tarjeta madre "${build.motherboard.name}" tiene socket ${mbSocket}. No encajan físicamente.`,
        affectedComponents: ['cpu', 'motherboard'],
        suggestion: `Elige una tarjeta madre con socket ${cpuSocket} o cambia el CPU a uno con socket ${mbSocket}.`,
      });
    }
  }

  // 1b. Cooler Socket Check (CPU vs Cooler)
  if (
    build.cpu?.specs.socket &&
    build.cooler?.specs.supportedSockets &&
    build.cooler.specs.supportedSockets.length > 0 &&
    !build.cooler.specs.supportedSockets.includes(build.cpu.specs.socket)
  ) {
    issues.push({
      id: 'cooler-socket-mismatch',
      severity: 'error',
      title: 'Anclaje de Disipador Incompatible',
      message: `El disipador "${build.cooler.name}" no incluye soporte para el socket ${build.cpu.specs.socket} de tu procesador.`,
      affectedComponents: ['cpu', 'cooler'],
      suggestion: `Elige un disipador compatible con socket ${build.cpu.specs.socket}.`,
    });
  }

  // 2. RAM Standard Check (Motherboard vs RAM)
  if (build.motherboard && build.ram) {
    const mbRamType = build.motherboard.specs.ramType;
    const ramType = build.ram.specs.ramType;

    if (mbRamType && ramType && mbRamType !== ramType) {
      issues.push({
        id: 'ram-type-mismatch',
        severity: 'error',
        title: 'Tipo de Memoria RAM Incompatible',
        message: `La tarjeta madre "${build.motherboard.name}" utiliza ranuras ${mbRamType}, mientras que la memoria elegida "${build.ram.name}" es ${ramType}. Las ranuras son físicamente distintas.`,
        affectedComponents: ['motherboard', 'ram'],
        suggestion: `Cambia la memoria a un módulo ${mbRamType} compatible con tu tarjeta madre.`,
      });
    }

    if (
      build.ram.specs.modulesCount &&
      build.motherboard.specs.ramSlots &&
      build.ram.specs.modulesCount > build.motherboard.specs.ramSlots
    ) {
      issues.push({
        id: 'ram-slots-exceeded',
        severity: 'error',
        title: 'Ranuras de Memoria Insuficientes',
        message: `El kit "${build.ram.name}" tiene ${build.ram.specs.modulesCount} módulos, pero la tarjeta madre sólo tiene ${build.motherboard.specs.ramSlots} ranuras.`,
        affectedComponents: ['motherboard', 'ram'],
        suggestion: `Elige un kit con hasta ${build.motherboard.specs.ramSlots} módulos o una tarjeta madre con más ranuras.`,
      });
    }

    if (
      build.ram.specs.capacityGB &&
      build.motherboard.specs.maxRamGb &&
      build.ram.specs.capacityGB > build.motherboard.specs.maxRamGb
    ) {
      issues.push({
        id: 'ram-capacity-exceeded',
        severity: 'error',
        title: 'Capacidad de RAM Superada',
        message: `Los ${build.ram.specs.capacityGB}GB superan el máximo soportado por la tarjeta madre (${build.motherboard.specs.maxRamGb}GB).`,
        affectedComponents: ['motherboard', 'ram'],
      });
    }
  }

  // 2b. CPU Memory Controller vs RAM Check
  if (
    build.cpu &&
    build.ram?.specs.ramType &&
    ((build.cpu.specs.supportedRam &&
      build.cpu.specs.supportedRam.length > 0 &&
      !build.cpu.specs.supportedRam.includes(build.ram.specs.ramType)) ||
      (!build.cpu.specs.supportedRam &&
        build.cpu.specs.socket === 'AM5' &&
        build.ram.specs.ramType !== 'DDR5') ||
      (!build.cpu.specs.supportedRam &&
        (build.cpu.specs.socket === 'AM4' ||
          build.cpu.specs.socket === 'LGA1200' ||
          build.cpu.specs.socket === 'LGA1151') &&
        build.ram.specs.ramType !== 'DDR4'))
  ) {
    issues.push({
      id: 'cpu-ram-mismatch',
      severity: 'error',
      title: 'Memoria RAM Incompatible con el Procesador',
      message: `El procesador "${build.cpu.name}" no soporta memoria ${build.ram.specs.ramType}.`,
      affectedComponents: ['cpu', 'ram'],
      suggestion: `Elige una memoria compatible con el procesador "${build.cpu.name}".`,
    });
  }

  // 3. Form Factor Check (Motherboard vs Case)
  if (build.motherboard && build.case) {
    const mbForm = build.motherboard.specs.formFactor;
    const supportedForms = build.case.specs.supportedFormFactors;

    if (mbForm && supportedForms && !supportedForms.includes(mbForm)) {
      issues.push({
        id: 'form-factor-mismatch',
        severity: 'error',
        title: 'Tamaño de Gabinete Insuficiente',
        message: `El gabinete "${build.case.name}" sólo admite tarjetas [${supportedForms.join(', ')}], pero la tarjeta madre "${build.motherboard.name}" es de tamaño ${mbForm}. No cabrá en el chasis.`,
        affectedComponents: ['motherboard', 'case'],
        suggestion: `Elige un gabinete que soporte formato ${mbForm} (como un Mid-Tower ATX estándar).`,
      });
    }
  }

  // 4. Power Supply Wattage Check
  if (build.psu) {
    const psuWattage = build.psu.specs.wattage ?? 500;

    if (psuWattage < estimatedWattage) {
      issues.push({
        id: 'psu-deficit',
        severity: 'error',
        title: '¡Peligro de Apagado! Potencia Insuficiente',
        message: `El consumo estimado total es de ~${estimatedWattage}W y tu fuente "${build.psu.name}" sólo entrega ${psuWattage}W. El equipo se apagará automáticamente al abrir juegos o programas pesados.`,
        affectedComponents: ['psu', 'gpu', 'cpu'],
        suggestion: `Te sugerimos una fuente de poder de al menos ${recommendedPsuWattage}W para garantizar estabilidad.`,
      });
    } else if (psuWattage < recommendedPsuWattage) {
      issues.push({
        id: 'psu-tight-margin',
        severity: 'warning',
        title: 'Margen Eléctrico Justo',
        message: `Tu fuente entrega ${psuWattage}W, lo cual cubre los ~${estimatedWattage}W mínimos, pero el fabricante de tu tarjeta gráfica recomienda ${recommendedPsuWattage}W para absorber picos de consumo transitorios.`,
        affectedComponents: ['psu', 'gpu'],
        suggestion: `Considera una fuente de ${recommendedPsuWattage}W si deseas evitar sobrecalentamiento de la fuente y tener margen para mejoras futuras.`,
      });
    }
  }

  // 5. GPU Clearance Check
  if (build.gpu && build.case) {
    const gpuLength = build.gpu.specs.gpuLengthMm;
    const maxGpuLength = build.case.specs.maxGpuLengthMm;

    if (gpuLength && maxGpuLength && gpuLength > maxGpuLength) {
      issues.push({
        id: 'gpu-clearance-exceeded',
        severity: 'error',
        title: 'La Tarjeta Gráfica Choca con el Gabinete',
        message: `La tarjeta de video mide ${gpuLength}mm de largo, pero el gabinete "${build.case.name}" sólo permite un espacio libre de hasta ${maxGpuLength}mm.`,
        affectedComponents: ['gpu', 'case'],
        suggestion: `Selecciona un gabinete más espacioso o una versión de tarjeta gráfica de dos ventiladores más compacta.`,
      });
    }
  }

  // 6. Cooler Height Clearance Check
  if (
    build.cooler &&
    build.case &&
    !build.cooler.specs.isLiquidAio &&
    build.cooler.specs.coolerHeightMm &&
    build.case.specs.maxCoolerHeightMm &&
    build.cooler.specs.coolerHeightMm > build.case.specs.maxCoolerHeightMm
  ) {
    issues.push({
      id: 'cooler-clearance-exceeded',
      severity: 'error',
      title: 'El Disipador Excede la Altura del Gabinete',
      message: `El disipador "${build.cooler.name}" mide ${build.cooler.specs.coolerHeightMm}mm de alto, superando los ${build.case.specs.maxCoolerHeightMm}mm del gabinete.`,
      affectedComponents: ['cooler', 'case'],
      suggestion: `Elige un gabinete más ancho o un disipador más bajo.`,
    });
  }

  const hasErrors = issues.some((i) => i.severity === 'error');
  const hasWarnings = issues.some((i) => i.severity === 'warning');

  return {
    isCompatible: !hasErrors,
    hasErrors,
    hasWarnings,
    estimatedWattage,
    issues,
  };
}

/** Keep client-side safety checks when an older Worker omits a newer rule. */
export function combineCompatibilityReports(
  local: CompatibilityReport,
  remote: CompatibilityReport | null,
): CompatibilityReport {
  if (!remote) return local;
  const localGraphicsIssue = local.issues.find((issue) => issue.id === 'dedicated-gpu-required');
  // The local model list can be newer than a deployed Worker (or vice versa).
  const remoteIssues = remote.issues.filter(
    (issue) => !issue.id.startsWith('MISSING_DEDICATED_GPU') || Boolean(localGraphicsIssue),
  );
  const issues = [
    ...local.issues,
    ...remoteIssues.filter((issue) =>
      !issue.id.startsWith('MISSING_DEDICATED_GPU') || !localGraphicsIssue),
  ];
  return {
    ...remote,
    isCompatible: !issues.some((issue) => issue.severity === 'error') && local.isCompatible,
    hasErrors: issues.some((issue) => issue.severity === 'error'),
    hasWarnings: issues.some((issue) => issue.severity === 'warning'),
    issues,
  };
}

export function checkComponentCompatibility(
  component: ComponentItem,
  currentBuild: BuildConfiguration,
): {
  isCompatible: boolean;
  severity: CompatibilitySeverity;
  reason?: string;
} {
  const testBuild: BuildConfiguration = {
    ...currentBuild,
    [component.category]: component,
  };

  const report = evaluateCompatibility(testBuild);
  const relevantError = report.issues.find(
    (issue) =>
      issue.severity === 'error' &&
      issue.affectedComponents.includes(component.category),
  );

  if (relevantError) {
    return {
      isCompatible: false,
      severity: 'error',
      reason: relevantError.message,
    };
  }

  const relevantWarning = report.issues.find((issue) =>
    issue.affectedComponents.includes(component.category),
  );

  if (relevantWarning) {
    return {
      isCompatible: true,
      severity: relevantWarning.severity,
      reason: relevantWarning.message,
    };
  }

  return {
    isCompatible: true,
    severity: 'ok',
  };
}

export function filterCompatibleComponents(
  items: ComponentItem[],
  currentBuild: BuildConfiguration,
): ComponentItem[] {
  return items.filter(
    (item) => checkComponentCompatibility(item, currentBuild).isCompatible,
  );
}

const SEARCH_ORDER: ComponentCategory[] = [
  'cpu',
  'motherboard',
  'ram',
  'cooler',
  'case',
  'gpu',
  'psu',
  'storage',
];

const EMPTY_BUILD: BuildConfiguration = {
  cpu: null,
  motherboard: null,
  gpu: null,
  ram: null,
  storage: null,
  cooler: null,
  psu: null,
  case: null,
};

type GroupedCatalog = Record<ComponentCategory, ComponentItem[]>;

const groupCatalogByCategory = (catalog: ComponentItem[]): GroupedCatalog => {
  const grouped: GroupedCatalog = {
    cpu: [],
    motherboard: [],
    gpu: [],
    ram: [],
    storage: [],
    cooler: [],
    psu: [],
    case: [],
  };
  for (const item of catalog) {
    grouped[item.category].push(item);
  }
  return grouped;
};

const getHighestWattagePsu = (psus: ComponentItem[]): ComponentItem | null => {
  if (psus.length === 0) return null;
  return psus.reduce((best, curr) =>
    (curr.specs.wattage ?? 500) > (best.specs.wattage ?? 500) ? curr : best,
  );
};

const canCompleteCompatibleBuild = (
  candidate: ComponentItem,
  currentBuild: BuildConfiguration,
  groupedCatalog: GroupedCatalog,
  maxPsu: ComponentItem | null,
): boolean => {
  const domains: Record<ComponentCategory, Array<ComponentItem | null>> = {
    cpu: [],
    motherboard: [],
    gpu: [],
    ram: [],
    storage: [],
    cooler: [],
    psu: [],
    case: [],
  };

  for (const cat of SEARCH_ORDER) {
    if (cat === candidate.category) {
      domains[cat] = [candidate];
    } else if (currentBuild[cat] !== null) {
      domains[cat] = [currentBuild[cat]];
    } else {
      const pool = groupedCatalog[cat];
      if (pool.length === 0) {
        domains[cat] = [null];
      } else if (cat === 'psu' && maxPsu) {
        domains[cat] = [maxPsu];
      } else if (cat === 'storage') {
        domains[cat] = [pool[0]];
      } else {
        domains[cat] = pool;
      }
    }
  }

  const workingBuild: BuildConfiguration = { ...EMPTY_BUILD };

  const dfs = (depth: number): boolean => {
    const cat = SEARCH_ORDER[depth];
    const choices = domains[cat];

    for (const choice of choices) {
      workingBuild[cat] = choice;
      if (!evaluateCompatibility(workingBuild).hasErrors) {
        if (depth === SEARCH_ORDER.length - 1 || dfs(depth + 1)) {
          return true;
        }
      }
    }

    workingBuild[cat] = null;
    return false;
  };

  return dfs(0);
};

/**
 * Pre-filtra el catálogo descartando piezas "huérfanas" que no puedan formar
 * ni un solo ensamble completo y compatible con el stock actual.
 * Tolera categorías sin stock (0 unidades) sin vaciar el resto del armador.
 */
export function filterViableCatalog(catalog: ComponentItem[]): ComponentItem[] {
  const grouped = groupCatalogByCategory(catalog);
  const maxPsu = getHighestWattagePsu(grouped.psu);

  return catalog.filter((item) =>
    canCompleteCompatibleBuild(item, EMPTY_BUILD, grouped, maxPsu),
  );
}

/**
 * Filtra las opciones de una categoría aplicando lookahead (Opción B):
 * solo devuelve componentes compatibles con la selección actual que ADEMÁS
 * permitan completar todos los pasos restantes sin callejones sin salida.
 */
export function filterViableComponentsForStep(
  category: ComponentCategory,
  viableCatalog: ComponentItem[],
  currentBuild: BuildConfiguration,
): ComponentItem[] {
  const grouped = groupCatalogByCategory(viableCatalog);
  const maxPsu = getHighestWattagePsu(grouped.psu);
  const candidates = grouped[category];

  return candidates.filter((candidate) =>
    canCompleteCompatibleBuild(candidate, currentBuild, grouped, maxPsu),
  );
}

export interface ZeroCompatibleDiagnosis {
  conflictingCategories: ComponentCategory[];
  shortHint: string;
  explanation: string;
}

const describeInstalledConstraint = (
  cat: ComponentCategory,
  item: ComponentItem,
): string => {
  const label = CATEGORY_INFO[cat].shortName;
  switch (cat) {
    case 'cpu':
      return item.specs.socket ? `${label} (${item.specs.socket})` : label;
    case 'motherboard': {
      const traits = [
        item.specs.socket,
        item.specs.ramType,
        item.specs.formFactor,
      ].filter(Boolean);
      return traits.length > 0 ? `${label} (${traits.join(' · ')})` : label;
    }
    case 'ram':
      return item.specs.ramType ? `${label} (${item.specs.ramType})` : label;
    case 'gpu':
      return item.specs.gpuLengthMm
        ? `${label} (${item.specs.gpuLengthMm}mm)`
        : label;
    case 'psu':
      return item.specs.wattage ? `${label} (${item.specs.wattage}W)` : label;
    case 'case':
      return item.specs.supportedFormFactors?.length
        ? `${label} (${item.specs.supportedFormFactors.join('/')})`
        : label;
    default:
      return label;
  }
};

const joinInSpanish = (parts: string[], conjunction: 'y' | 'o'): string => {
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];
  if (parts.length === 2) return `${parts[0]} ${conjunction} ${parts[1]}`;
  return `${parts.slice(0, -1).join(', ')} ${conjunction} ${parts[parts.length - 1]}`;
};

export function diagnoseZeroCompatibleOptions(
  category: ComponentCategory,
  items: ComponentItem[],
  currentBuild: BuildConfiguration,
  viableCatalog?: ComponentItem[],
): ZeroCompatibleDiagnosis {
  if (items.length === 0) {
    return {
      conflictingCategories: [],
      shortHint: 'Sin stock disponible en catálogo',
      explanation: `Actualmente no hay unidades cargadas en el catálogo para ${CATEGORY_INFO[category].shortName.toLowerCase()}.`,
    };
  }

  const conflictCounts = new Map<ComponentCategory, number>();

  for (const candidate of items) {
    const testBuild: BuildConfiguration = {
      ...currentBuild,
      [category]: candidate,
    };
    const report = evaluateCompatibility(testBuild);
    const blockingIssues = report.issues.filter(
      (issue) =>
        issue.severity === 'error' &&
        issue.affectedComponents.includes(category),
    );

    for (const issue of blockingIssues) {
      for (const affected of issue.affectedComponents) {
        if (affected !== category && currentBuild[affected]) {
          conflictCounts.set(
            affected,
            (conflictCounts.get(affected) ?? 0) + 1,
          );
        }
      }
    }
  }

  let conflictingCategories = [...conflictCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat);

  // Si el bloqueo proviene de lookahead multi-paso (ej. borrador viejo incompatible), detectar qué pieza destraba el camino
  if (conflictingCategories.length === 0 && viableCatalog && viableCatalog.length > 0) {
    for (const installedCat of SEARCH_ORDER) {
      if (installedCat !== category && currentBuild[installedCat]) {
        const relaxedBuild: BuildConfiguration = {
          ...currentBuild,
          [installedCat]: null,
        };
        if (
          filterViableComponentsForStep(category, viableCatalog, relaxedBuild)
            .length > 0
        ) {
          conflictingCategories.push(installedCat);
        }
      }
    }
  }

  if (conflictingCategories.length === 0) {
    return {
      conflictingCategories: [],
      shortHint: 'Revisá los componentes seleccionados',
      explanation: `No encontramos ningún ${CATEGORY_INFO[category].shortName.toLowerCase()} compatible con tu configuración actual.`,
    };
  }

  const detailedNames = conflictingCategories.map((cat) =>
    describeInstalledConstraint(cat, currentBuild[cat]!),
  );
  const shortNames = conflictingCategories.map(
    (cat) => CATEGORY_INFO[cat].shortName,
  );

  return {
    conflictingCategories,
    shortHint: `Cambiá ${joinInSpanish(shortNames, 'o')} para ver opciones`,
    explanation: `Ningún modelo en stock es compatible con tu selección de ${joinInSpanish(
      detailedNames,
      'y',
    )}. Cambiá ${joinInSpanish(
      shortNames,
      'o',
    )} para habilitar opciones en este paso.`,
  };
}
