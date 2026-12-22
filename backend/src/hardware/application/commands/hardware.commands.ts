import { generateShareCode } from '../../../shared/utils/share-code.ts';
import type { HardwareComponent, PCBuild, SharedBuild } from '../../domain/entities.ts';
import { GuardianAngelRuleEngine } from '../../domain/rules/rule-engine.ts';
import {
  type CatalogDiffReport,
  CatalogDiffValidator,
} from '../../domain/services/catalog-diff.validator.ts';
import type {
  AiHardwareExtractorPort,
  BuildValidationReport,
  ExcelCatalogExtractorPort,
  HardwareRepositoryPort,
} from '../../domain/ports.ts';
import {
  type ComponentSelectionIds,
  EvaluateBuildWithAiQuery,
  ValidateBuildQuery,
} from '../queries/hardware.queries.ts';

export class ShareBuildCommand {
  public constructor(
    private readonly repository: HardwareRepositoryPort,
    private readonly validateBuildQuery: ValidateBuildQuery,
    private readonly evaluateBuildWithAiQuery?: EvaluateBuildWithAiQuery,
  ) {}

  public async execute(
    selection: ComponentSelectionIds,
  ): Promise<{ sharedBuild: SharedBuild; validation: BuildValidationReport }> {
    const assemblyFee =
      selection.priceBuildEnsamble !== undefined
        ? selection.priceBuildEnsamble
        : selection.includeAssemblyService
          ? 10
          : null;
    const additionalFee = assemblyFee ?? 0;

    if (this.evaluateBuildWithAiQuery) {
      const { build, validation, aiEvaluation } =
        await this.evaluateBuildWithAiQuery.execute(selection);

      const sharedBuild: SharedBuild = {
        shareCode: generateShareCode(8),
        build,
        totalPriceUsd: Number((validation.totalPriceUsd + additionalFee).toFixed(2)),
        priceBuildEnsamble: assemblyFee,
        isCompatible: validation.isCompatible,
        aiEvaluation,
        createdAt: new Date(),
      };

      const saved = await this.repository.saveSharedBuild(sharedBuild);
      return { sharedBuild: saved, validation };
    }

    const { build, validation } = await this.validateBuildQuery.execute(selection);

    const sharedBuild: SharedBuild = {
      shareCode: generateShareCode(8),
      build,
      totalPriceUsd: Number((validation.totalPriceUsd + additionalFee).toFixed(2)),
      priceBuildEnsamble: assemblyFee,
      isCompatible: validation.isCompatible,
      createdAt: new Date(),
    };

    const saved = await this.repository.saveSharedBuild(sharedBuild);
    return { sharedBuild: saved, validation };
  }
}

export interface UpdateSharedBuildInput {
  readonly shareCode: string;
  readonly name?: string | undefined;
  readonly priceBuildEnsamble?: number | null | undefined;
  readonly includeAssemblyService?: boolean | undefined;
  readonly targetBudgetUsd?: number | null | undefined;
  readonly cpuId?: string | null | undefined;
  readonly motherboardId?: string | null | undefined;
  readonly ramIds?: readonly string[] | undefined;
  readonly gpuId?: string | null | undefined;
  readonly storageIds?: readonly string[] | undefined;
  readonly psuId?: string | null | undefined;
  readonly caseId?: string | null | undefined;
  readonly coolerId?: string | null | undefined;
}

export class UpdateSharedBuildCommand {
  public constructor(
    private readonly repository: HardwareRepositoryPort,
    private readonly ruleEngine: GuardianAngelRuleEngine,
    private readonly validateBuildQuery?: ValidateBuildQuery,
    private readonly evaluateBuildWithAiQuery?: EvaluateBuildWithAiQuery,
  ) {}

  public async execute(input: UpdateSharedBuildInput): Promise<SharedBuild | null> {
    const existing = await this.repository.findSharedBuildByCode(input.shareCode);
    if (!existing) return null;

    const assemblyFee =
      input.priceBuildEnsamble !== undefined
        ? input.priceBuildEnsamble
        : input.includeAssemblyService !== undefined
          ? (input.includeAssemblyService ? 10 : null)
          : existing.priceBuildEnsamble ?? (existing.build.includeAssemblyService ? 10 : null);

    const includeAssemblyService =
      typeof input.includeAssemblyService === 'boolean'
        ? input.includeAssemblyService
        : assemblyFee != null && assemblyFee > 0;

    const hasComponentChange =
      input.cpuId !== undefined ||
      input.motherboardId !== undefined ||
      input.ramIds !== undefined ||
      input.gpuId !== undefined ||
      input.storageIds !== undefined ||
      input.psuId !== undefined ||
      input.caseId !== undefined ||
      input.coolerId !== undefined;

    const resolveSingleId = (
      incoming: string | null | undefined,
      currentId: string | undefined,
    ): string | undefined => {
      if (incoming === null) return undefined;
      if (incoming !== undefined) return incoming;
      return currentId;
    };

    const nextName = input.name ?? existing.build.name;
    const cpuId = resolveSingleId(input.cpuId, existing.build.cpu?.id);
    const motherboardId = resolveSingleId(input.motherboardId, existing.build.motherboard?.id);
    const gpuId = resolveSingleId(input.gpuId, existing.build.gpu?.id);
    const psuId = resolveSingleId(input.psuId, existing.build.psu?.id);
    const caseId = resolveSingleId(input.caseId, existing.build.pcCase?.id);
    const coolerId = resolveSingleId(input.coolerId, existing.build.cooler?.id);
    const ramIds =
      input.ramIds !== undefined
        ? input.ramIds
        : existing.build.ram?.map((r) => r.id);
    const storageIds =
      input.storageIds !== undefined
        ? input.storageIds
        : existing.build.storage?.map((s) => s.id);

    const rawNextBudget =
      input.targetBudgetUsd !== undefined
        ? input.targetBudgetUsd
        : existing.build.targetBudgetUsd;
    const nextTargetBudgetUsd =
      typeof rawNextBudget === 'number' && rawNextBudget > 0 ? rawNextBudget : null;

    const selection: ComponentSelectionIds = {
      name: nextName,
      includeAssemblyService,
      priceBuildEnsamble: assemblyFee,
      ...(nextTargetBudgetUsd !== null ? { targetBudgetUsd: nextTargetBudgetUsd } : {}),
      ...(cpuId ? { cpuId } : {}),
      ...(motherboardId ? { motherboardId } : {}),
      ...(ramIds && ramIds.length > 0 ? { ramIds } : {}),
      ...(gpuId ? { gpuId } : {}),
      ...(storageIds && storageIds.length > 0 ? { storageIds } : {}),
      ...(psuId ? { psuId } : {}),
      ...(caseId ? { caseId } : {}),
      ...(coolerId ? { coolerId } : {}),
    };

    const existingWithoutBudget: PCBuild = {
      ...existing.build,
      name: nextName,
      includeAssemblyService,
      priceBuildEnsamble: assemblyFee,
    };
    if (nextTargetBudgetUsd === null && 'targetBudgetUsd' in existingWithoutBudget) {
      delete (existingWithoutBudget as { targetBudgetUsd?: number | null }).targetBudgetUsd;
    }

    let nextBuild: PCBuild =
      nextTargetBudgetUsd !== null
        ? { ...existingWithoutBudget, targetBudgetUsd: nextTargetBudgetUsd }
        : existingWithoutBudget;
    let nextAiEvaluation = existing.aiEvaluation;
    let baseReport: BuildValidationReport = this.ruleEngine.validate(nextBuild);

    if (hasComponentChange && this.evaluateBuildWithAiQuery) {
      const evaluated = await this.evaluateBuildWithAiQuery.execute(selection);
      nextBuild = {
        ...evaluated.build,
        includeAssemblyService,
        priceBuildEnsamble: assemblyFee,
      };
      baseReport = evaluated.validation;
      nextAiEvaluation = evaluated.aiEvaluation;
    } else if (hasComponentChange && this.validateBuildQuery) {
      const validated = await this.validateBuildQuery.execute(selection);
      nextBuild = {
        ...validated.build,
        includeAssemblyService,
        priceBuildEnsamble: assemblyFee,
      };
      baseReport = validated.validation;
    }

    const totalWithAssembly = Number((baseReport.totalPriceUsd + (assemblyFee ?? 0)).toFixed(2));

    return this.repository.updateSharedBuild(input.shareCode, {
      name: nextName,
      build: nextBuild,
      priceBuildEnsamble: assemblyFee,
      includeAssemblyService,
      totalPriceUsd: totalWithAssembly,
      isCompatible: baseReport.isCompatible,
      ...(nextAiEvaluation ? { aiEvaluation: nextAiEvaluation } : {}),
    });
  }
}

export interface AnalyzeCatalogResult extends CatalogDiffReport {
  readonly totalRowsScanned: number;
  readonly totalRawItemsExtracted: number;
}

export class AnalyzeCatalogExcelCommand {
  private readonly chunkSize: number;
  private readonly concurrency: number;

  public constructor(
    private readonly excelExtractor: ExcelCatalogExtractorPort,
    private readonly aiExtractor: AiHardwareExtractorPort,
    private readonly repository: HardwareRepositoryPort,
    chunkSize = 40,
    concurrency = 4,
  ) {
    this.chunkSize = chunkSize;
    this.concurrency = concurrency;
  }

  public async execute(
    fileBuffer: ArrayBuffer,
    mapping?: import('../../domain/ports.ts').ExcelColumnMapping,
  ): Promise<AnalyzeCatalogResult> {
    const [extraction, existingCatalog] = await Promise.all([
      this.excelExtractor.extractFromBuffer(fileBuffer, mapping),
      this.repository.findCatalog(),
    ]);

    const batches: (typeof extraction.items)[] = [];
    for (let i = 0; i < extraction.items.length; i += this.chunkSize) {
      batches.push(extraction.items.slice(i, i + this.chunkSize));
    }

    const batchResults: (readonly HardwareComponent[])[] = new Array(batches.length);
    let cursor = 0;
    const workerCount = Math.min(this.concurrency, Math.max(1, batches.length));

    await Promise.all(
      Array.from({ length: workerCount }, async () => {
        while (cursor < batches.length) {
          const idx = cursor;
          cursor += 1;
          const batch = batches[idx];
          if (!batch || batch.length === 0) {
            batchResults[idx] = [];
            continue;
          }
          batchResults[idx] = await this.aiExtractor.extractComponentsFromCatalogItems(batch);
        }
      }),
    );

    const extractedComponents: HardwareComponent[] = [];
    for (const classified of batchResults) {
      if (classified) extractedComponents.push(...classified);
    }

    const diffReport = CatalogDiffValidator.validate(extractedComponents, existingCatalog);

    return {
      ...diffReport,
      totalRowsScanned: extraction.totalRowsScanned,
      totalRawItemsExtracted: extraction.items.length,
    };
  }
}

export interface CommitCatalogImportResult {
  readonly upsertedCount: number;
  readonly newCount: number;
  readonly modifiedCount: number;
  readonly skippedUnchangedCount: number;
}

export class CommitCatalogImportCommand {
  public constructor(private readonly repository: HardwareRepositoryPort) {}

  public async execute(
    components: readonly HardwareComponent[],
  ): Promise<CommitCatalogImportResult> {
    if (components.length === 0) {
      return {
        upsertedCount: 0,
        newCount: 0,
        modifiedCount: 0,
        skippedUnchangedCount: 0,
      };
    }

    const existing = await this.repository.findCatalog();
    const diffReport = CatalogDiffValidator.validate(components, existing);
    const actionable = diffReport.items
      .filter((item) => item.status === 'NEW' || item.status === 'MODIFIED')
      .map((item) => item.component);

    if (actionable.length === 0) {
      return {
        upsertedCount: 0,
        newCount: diffReport.summary.newCount,
        modifiedCount: diffReport.summary.modifiedCount,
        skippedUnchangedCount: diffReport.summary.unchangedCount,
      };
    }

    const result = await this.repository.upsertManyComponents(actionable);
    return {
      upsertedCount: result.upsertedCount,
      newCount: diffReport.summary.newCount,
      modifiedCount: diffReport.summary.modifiedCount,
      skippedUnchangedCount: diffReport.summary.unchangedCount,
    };
  }
}

export interface ImportCatalogResult {
  readonly totalRowsParsed: number;
  readonly totalComponentsExtracted: number;
  readonly upsertedCount: number;
  readonly batchesProcessed: number;
}

export class ImportCatalogExcelCommand {
  private readonly chunkSize: number;

  public constructor(
    private readonly excelExtractor: ExcelCatalogExtractorPort,
    private readonly aiExtractor: AiHardwareExtractorPort,
    private readonly repository: HardwareRepositoryPort,
    chunkSize = 25,
  ) {
    this.chunkSize = chunkSize;
  }

  public async execute(
    fileBuffer: ArrayBuffer,
    mapping?: import('../../domain/ports.ts').ExcelColumnMapping,
  ): Promise<ImportCatalogResult> {
    const extraction = await this.excelExtractor.extractFromBuffer(fileBuffer, mapping);
    let totalComponentsExtracted = 0;
    let upsertedCount = 0;
    let batchesProcessed = 0;

    for (let i = 0; i < extraction.items.length; i += this.chunkSize) {
      const batch = extraction.items.slice(i, i + this.chunkSize);
      const extracted = await this.aiExtractor.extractComponentsFromCatalogItems(batch);
      totalComponentsExtracted += extracted.length;

      if (extracted.length > 0) {
        const result = await this.repository.upsertManyComponents(extracted);
        upsertedCount += result.upsertedCount;
      }
      batchesProcessed += 1;
    }

    return {
      totalRowsParsed: extraction.items.length,
      totalComponentsExtracted,
      upsertedCount,
      batchesProcessed,
    };
  }
}
