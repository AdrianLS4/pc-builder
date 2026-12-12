import type {
  AiBuildEvaluatorPort,
  BuildValidationReport,
  CatalogFilter,
  HardwareRepositoryPort,
} from '../../domain/ports.ts';
import type {
  BuildAiEvaluation,
  BuildAiParaEl10,
  CatalogSwapRecommendation,
} from '../../domain/value-objects.ts';
import type {
  CaseSpecs,
  CoolerSpecs,
  CpuSpecs,
  GpuSpecs,
  HardwareComponent,
  MotherboardSpecs,
  PCBuild,
  PsuSpecs,
  RamSpecs,
  SharedBuild,
  StorageSpecs,
} from '../../domain/entities.ts';
import { GuardianAngelRuleEngine } from '../../domain/rules/rule-engine.ts';

export interface ComponentSelectionIds {
  readonly name: string;
  readonly ownerId?: string;
  readonly includeAssemblyService?: boolean;
  readonly priceBuildEnsamble?: number | null;
  readonly targetBudgetUsd?: number | null;
  readonly cpuId?: string;
  readonly motherboardId?: string;
  readonly ramIds?: readonly string[];
  readonly gpuId?: string;
  readonly storageIds?: readonly string[];
  readonly psuId?: string;
  readonly caseId?: string;
  readonly coolerId?: string;
}

export class GetCatalogQuery {
  public constructor(private readonly repository: HardwareRepositoryPort) {}

  public async execute(filter?: CatalogFilter): Promise<readonly HardwareComponent[]> {
    return this.repository.findCatalog(filter);
  }
}

export class GetBuildByCodeQuery {
  public constructor(private readonly repository: HardwareRepositoryPort) {}

  public async execute(shareCode: string): Promise<SharedBuild | null> {
    return this.repository.findSharedBuildByCode(shareCode);
  }
}

export class ValidateBuildQuery {
  public constructor(
    private readonly repository: HardwareRepositoryPort,
    private readonly ruleEngine: GuardianAngelRuleEngine = new GuardianAngelRuleEngine(),
  ) {}

  public async hydrateBuild(selection: ComponentSelectionIds): Promise<PCBuild> {
    const allIds = [
      selection.cpuId,
      selection.motherboardId,
      ...(selection.ramIds ?? []),
      selection.gpuId,
      ...(selection.storageIds ?? []),
      selection.psuId,
      selection.caseId,
      selection.coolerId,
    ].filter((id): id is string => Boolean(id));

    const uniqueIds = Array.from(new Set(allIds));
    const components = uniqueIds.length > 0 ? await this.repository.findByIds(uniqueIds) : [];
    const byId = new Map(components.map((c) => [c.id, c]));

    const cpu = selection.cpuId
      ? (byId.get(selection.cpuId) as HardwareComponent<CpuSpecs> | undefined)
      : undefined;
    const motherboard = selection.motherboardId
      ? (byId.get(selection.motherboardId) as HardwareComponent<MotherboardSpecs> | undefined)
      : undefined;
    const gpu = selection.gpuId
      ? (byId.get(selection.gpuId) as HardwareComponent<GpuSpecs> | undefined)
      : undefined;
    const psu = selection.psuId
      ? (byId.get(selection.psuId) as HardwareComponent<PsuSpecs> | undefined)
      : undefined;
    const pcCase = selection.caseId
      ? (byId.get(selection.caseId) as HardwareComponent<CaseSpecs> | undefined)
      : undefined;
    const cooler = selection.coolerId
      ? (byId.get(selection.coolerId) as HardwareComponent<CoolerSpecs> | undefined)
      : undefined;

    const ram = selection.ramIds
      ?.map((id) => byId.get(id) as HardwareComponent<RamSpecs> | undefined)
      .filter((c): c is HardwareComponent<RamSpecs> => c?.specs.category === 'RAM');

    const storage = selection.storageIds
      ?.map((id) => byId.get(id) as HardwareComponent<StorageSpecs> | undefined)
      .filter((c): c is HardwareComponent<StorageSpecs> => c?.specs.category === 'STORAGE');

    return {
      name: selection.name,
      ...(selection.ownerId ? { ownerId: selection.ownerId } : {}),
      ...(typeof selection.includeAssemblyService === 'boolean'
        ? { includeAssemblyService: selection.includeAssemblyService }
        : {}),
      ...(selection.priceBuildEnsamble !== undefined
        ? { priceBuildEnsamble: selection.priceBuildEnsamble }
        : {}),
      ...(typeof selection.targetBudgetUsd === 'number' && selection.targetBudgetUsd > 0
        ? { targetBudgetUsd: selection.targetBudgetUsd }
        : {}),
      ...(cpu ? { cpu } : {}),
      ...(motherboard ? { motherboard } : {}),
      ...(ram && ram.length > 0 ? { ram } : {}),
      ...(gpu ? { gpu } : {}),
      ...(storage && storage.length > 0 ? { storage } : {}),
      ...(psu ? { psu } : {}),
      ...(pcCase ? { pcCase } : {}),
      ...(cooler ? { cooler } : {}),
    };
  }

  public async execute(
    selection: ComponentSelectionIds,
  ): Promise<{ build: PCBuild; validation: BuildValidationReport }> {
    const build = await this.hydrateBuild(selection);
    const validation = this.ruleEngine.validate(build);
    return { build, validation };
  }
}

export class EvaluateBuildWithAiQuery {
  public constructor(
    private readonly repository: HardwareRepositoryPort,
    private readonly validateBuildQuery: ValidateBuildQuery,
    private readonly aiEvaluator: AiBuildEvaluatorPort,
  ) {}

  public async execute(selection: ComponentSelectionIds): Promise<{
    build: PCBuild;
    validation: BuildValidationReport;
    aiEvaluation: BuildAiEvaluation;
  }> {
    const [{ build, validation }, availableCatalog] = await Promise.all([
      this.validateBuildQuery.execute(selection),
      this.repository.findCatalog({ inStockOnly: true }),
    ]);

    const targetBudgetUsd =
      typeof build.targetBudgetUsd === 'number' && build.targetBudgetUsd > 0
        ? build.targetBudgetUsd
        : null;

    const rawEvaluation = await this.aiEvaluator.evaluateCompleteBuild({
      build,
      validation,
      availableCatalog,
      ...(targetBudgetUsd !== null ? { targetBudgetUsd } : {}),
    });

    // Anti-hallucination guard: only keep recommendations matching real in-stock catalog IDs
    const catalogById = new Map(availableCatalog.map((item) => [item.id, item]));
    const selectedIds = new Set(
      [
        build.cpu?.id,
        build.motherboard?.id,
        ...(build.ram?.map((r) => r.id) ?? []),
        build.gpu?.id,
        ...(build.storage?.map((s) => s.id) ?? []),
        build.psu?.id,
        build.pcCase?.id,
        build.cooler?.id,
      ].filter((id): id is string => Boolean(id)),
    );

    const verifiedRecommendations: CatalogSwapRecommendation[] = [];
    for (const rec of rawEvaluation.catalogRecommendations) {
      const realItem = catalogById.get(rec.recommendedComponentId);
      if (realItem && !selectedIds.has(realItem.id)) {
        verifiedRecommendations.push({
          category: realItem.specs.category,
          recommendedComponentId: realItem.id,
          recommendedComponentName: realItem.name,
          priceUsd: realItem.priceUsd,
          reason: rec.reason,
        });
      }
    }

    const clampedScore = Math.max(
      1,
      Math.min(10, Number(rawEvaluation.scoreOutOf10.toFixed(1))),
    );
    const graphicsIssue = validation.issues.find((issue) => issue.code === 'MISSING_DEDICATED_GPU');
    const missingGraphics = Boolean(graphicsIssue);
    const safeScore = missingGraphics ? Math.min(clampedScore, 4.5) : clampedScore;
    const graphicsWarning = graphicsIssue?.message ?? '';
    const gpuSuggestion = missingGraphics
      ? availableCatalog.find((item) => item.specs.category === 'GPU' && item.stock > 0)
      : undefined;
    if (gpuSuggestion && !verifiedRecommendations.some((item) => item.category === 'GPU')) {
      verifiedRecommendations.unshift({
        category: 'GPU',
        recommendedComponentId: gpuSuggestion.id,
        recommendedComponentName: gpuSuggestion.name,
        priceUsd: gpuSuggestion.priceUsd,
        reason: 'Es necesaria para obtener imagen con este procesador.',
      });
    }

    const parael10 = this.resolveParaEl10({
      rawParaEl10: rawEvaluation.parael10,
      clampedScore: safeScore,
      verifiedRecommendations,
      bottleneckAnalysis: rawEvaluation.bottleneckAnalysis,
    });

    return {
      build,
      validation,
      aiEvaluation: {
        ...rawEvaluation,
        scoreOutOf10: safeScore,
        ...(missingGraphics ? {
          tierLabel: 'Falta gráfica obligatoria',
          verdictSummary: graphicsWarning,
          bottleneckAnalysis: graphicsWarning,
          gamingAndWorkloads: [graphicsWarning],
          parael10: {
            necesario: true,
            recomendacion: gpuSuggestion
              ? `Agregá ${gpuSuggestion.name} para que el equipo dé imagen y luego revisá el resto del ensamble.`
              : 'Agregá una tarjeta gráfica dedicada para que el equipo dé imagen.',
          },
        } : { parael10 }),
        catalogRecommendations: verifiedRecommendations,
      },
    };
  }

  private resolveParaEl10(params: {
    readonly rawParaEl10: BuildAiEvaluation['parael10'];
    readonly clampedScore: number;
    readonly verifiedRecommendations: readonly CatalogSwapRecommendation[];
    readonly bottleneckAnalysis: string;
  }): BuildAiParaEl10 {
    const { rawParaEl10, clampedScore, verifiedRecommendations, bottleneckAnalysis } = params;
    const isAlreadyTen = clampedScore >= 10;
    const rawRec =
      typeof rawParaEl10?.recomendacion === 'string' ? rawParaEl10.recomendacion.trim() : '';

    if (rawRec.length > 0) {
      const necesario = isAlreadyTen
        ? false
        : typeof rawParaEl10?.necesario === 'boolean'
          ? rawParaEl10.necesario
          : true;
      return {
        necesario,
        recomendacion: rawRec,
      };
    }

    if (isAlreadyTen) {
      return {
        necesario: false,
        recomendacion:
          '¡Tu equipo ya alcanzó el 10/10! Está completamente balanceado y no requiere cambios.',
      };
    }

    const topRec = verifiedRecommendations[0];
    if (topRec) {
      return {
        necesario: true,
        recomendacion: `Para llegar al 10/10, considerá cambiar ${topRec.category} por ${topRec.recommendedComponentName}: ${topRec.reason}`,
      };
    }

    return {
      necesario: true,
      recomendacion:
        bottleneckAnalysis ||
        'Optimizá el componente más ajustado de tu configuración para alcanzar el 10/10.',
    };
  }
}
