import type { CloudflareBindings } from '../../core/config.ts';
import { createSupabaseClient } from '../../core/database.ts';
import {
  type AuthenticatedPrincipal,
  SupabaseJwtVerifier,
} from '../../core/security/supabase-jwt.ts';
import {
  AnalyzeCatalogExcelCommand,
  CommitCatalogImportCommand,
  ImportCatalogExcelCommand,
  ShareBuildCommand,
  UpdateSharedBuildCommand,
} from '../../hardware/application/commands/hardware.commands.ts';
import {
  EvaluateBuildWithAiQuery,
  GetBuildByCodeQuery,
  GetCatalogQuery,
  ValidateBuildQuery,
} from '../../hardware/application/queries/hardware.queries.ts';
import { ExtractCatalogQuery } from '../../hardware/application/queries/extract-catalog.query.ts';
import type {
  AiBuildEvaluatorPort,
  AiHardwareExtractorPort,
  HardwareRepositoryPort,
} from '../../hardware/domain/ports.ts';
import { GuardianAngelRuleEngine } from '../../hardware/domain/rules/rule-engine.ts';
import { ExcelJsCatalogExtractor } from '../../hardware/infrastructure/excel/exceljs-extractor.ts';
import {
  GeminiBuildEvaluatorAdapter,
  GeminiHardwareExtractorAdapter,
} from '../../hardware/infrastructure/ai/llm.adapter.ts';
import { SupabaseHardwareRepository } from '../../hardware/infrastructure/persistence/supabase-hardware.repository.ts';

export interface RequestContainer {
  readonly jwtVerifier: SupabaseJwtVerifier;
  readonly getCatalogQuery: GetCatalogQuery;
  readonly validateBuildQuery: ValidateBuildQuery;
  readonly evaluateBuildWithAiQuery: EvaluateBuildWithAiQuery;
  readonly aiBuildEvaluator: AiBuildEvaluatorPort;
  readonly getBuildByCodeQuery: GetBuildByCodeQuery;
  readonly shareBuildCommand: ShareBuildCommand;
  readonly updateSharedBuildCommand: UpdateSharedBuildCommand;
  readonly importCatalogExcelCommand: ImportCatalogExcelCommand;
  readonly analyzeCatalogExcelCommand: AnalyzeCatalogExcelCommand;
  readonly commitCatalogImportCommand: CommitCatalogImportCommand;
  readonly extractCatalogQuery: ExtractCatalogQuery;
  readonly aiHardwareExtractor: AiHardwareExtractorPort;
  readonly hardwareRepository: HardwareRepositoryPort;
}

export interface HonoVariables {
  readonly container: RequestContainer;
  readonly principal?: AuthenticatedPrincipal;
}

export function buildRequestContainer(
  env: CloudflareBindings,
  useServiceRole = false,
  geminiApiKeyOverride?: string,
): RequestContainer {
  const effectiveGeminiKey = geminiApiKeyOverride?.trim() || env.GEMINI_API_KEY;
  const supabase = createSupabaseClient(env, useServiceRole);
  const repository = new SupabaseHardwareRepository(supabase);
  const ruleEngine = new GuardianAngelRuleEngine();

  const getCatalogQuery = new GetCatalogQuery(repository);
  const validateBuildQuery = new ValidateBuildQuery(repository, ruleEngine);
  const aiBuildEvaluator = new GeminiBuildEvaluatorAdapter(effectiveGeminiKey);
  const evaluateBuildWithAiQuery = new EvaluateBuildWithAiQuery(
    repository,
    validateBuildQuery,
    aiBuildEvaluator,
  );
  const getBuildByCodeQuery = new GetBuildByCodeQuery(repository);
  const shareBuildCommand = new ShareBuildCommand(
    repository,
    validateBuildQuery,
    evaluateBuildWithAiQuery,
  );
  const updateSharedBuildCommand = new UpdateSharedBuildCommand(
    repository,
    ruleEngine,
    validateBuildQuery,
    evaluateBuildWithAiQuery,
  );

  const excelCatalogExtractor = new ExcelJsCatalogExtractor();
  const extractCatalogQuery = new ExtractCatalogQuery(excelCatalogExtractor);
  const aiExtractor = new GeminiHardwareExtractorAdapter(effectiveGeminiKey);
  const importCatalogExcelCommand = new ImportCatalogExcelCommand(
    excelCatalogExtractor,
    aiExtractor,
    repository,
  );
  const analyzeCatalogExcelCommand = new AnalyzeCatalogExcelCommand(
    excelCatalogExtractor,
    aiExtractor,
    repository,
  );
  const commitCatalogImportCommand = new CommitCatalogImportCommand(repository);

  return {
    jwtVerifier: new SupabaseJwtVerifier(env.SUPABASE_JWT_SECRET, supabase),
    getCatalogQuery,
    validateBuildQuery,
    evaluateBuildWithAiQuery,
    aiBuildEvaluator,
    getBuildByCodeQuery,
    shareBuildCommand,
    updateSharedBuildCommand,
    importCatalogExcelCommand,
    analyzeCatalogExcelCommand,
    commitCatalogImportCommand,
    extractCatalogQuery,
    aiHardwareExtractor: aiExtractor,
    hardwareRepository: repository,
  };
}
