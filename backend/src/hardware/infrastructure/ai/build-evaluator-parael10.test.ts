import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { CpuSpecs, GpuSpecs, HardwareComponent } from '../../domain/entities.ts';
import type { AiBuildEvaluatorPort, HardwareRepositoryPort } from '../../domain/ports.ts';
import type { BuildAiEvaluation } from '../../domain/value-objects.ts';
import { GuardianAngelRuleEngine } from '../../domain/rules/rule-engine.ts';
import { EvaluateBuildWithAiQuery, ValidateBuildQuery } from '../../application/queries/hardware.queries.ts';
import { GeminiBuildEvaluatorAdapter } from './llm.adapter.ts';
import { BUILD_EVALUATOR_SYSTEM_PROMPT } from './prompts.ts';

const sampleCpu: HardwareComponent<CpuSpecs> = {
  id: 'cpu-r5-7600',
  sku: 'AMD-7600',
  name: 'AMD Ryzen 5 7600',
  brand: 'AMD',
  priceUsd: 199,
  stock: 10,
  specs: {
    category: 'CPU',
    socket: 'AM5',
    tdpWatts: 65,
    supportedRam: ['DDR5'],
    includesCooler: true,
    hasIntegratedGraphics: true,
  },
};

const sampleX3dCpu: HardwareComponent<CpuSpecs> = {
  id: 'cpu-r7-7800x3d',
  sku: 'AMD-7800X3D',
  name: 'AMD Ryzen 7 7800X3D',
  brand: 'AMD',
  priceUsd: 399,
  stock: 5,
  specs: {
    category: 'CPU',
    socket: 'AM5',
    tdpWatts: 120,
    supportedRam: ['DDR5'],
    includesCooler: false,
    hasIntegratedGraphics: true,
  },
};

const sampleGpu: HardwareComponent<GpuSpecs> = {
  id: 'gpu-4070',
  sku: 'NV-4070-12G',
  name: 'NVIDIA RTX 4070 12GB',
  brand: 'NVIDIA',
  priceUsd: 549,
  stock: 4,
  specs: {
    category: 'GPU',
    vramGb: 12,
    tdpWatts: 200,
    lengthMm: 260,
    recommendedPsuWatts: 650,
  },
};

describe('Ángel de la Guarda parael10 insight', () => {
  it('overrides an optimistic AI score when i9-12900KF has no GPU', async () => {
    const cpu: HardwareComponent<CpuSpecs> = {
      ...sampleCpu,
      name: 'Intel Core i9-12900KF',
      specs: { ...sampleCpu.specs, socket: 'LGA1700', hasIntegratedGraphics: false },
    };
    const repo = {
      async findCatalog() { return [cpu, sampleGpu]; },
      async findByIds(ids: readonly string[]) { return [cpu, sampleGpu].filter((item) => ids.includes(item.id)); },
    } as unknown as HardwareRepositoryPort;
    const optimisticAi: AiBuildEvaluatorPort = {
      async evaluateCompleteBuild() {
        return {
          scoreOutOf10: 7.5,
          tierLabel: 'Excelente',
          verdictSummary: 'Todo bien.',
          gamingAndWorkloads: ['Gaming 4K'],
          bottleneckAnalysis: 'Sin problemas.',
          upgradeEase: 'Buena.',
          catalogRecommendations: [],
        };
      },
      async generateMarketingTitles() { return []; },
    };
    const rules = new GuardianAngelRuleEngine();
    const query = new EvaluateBuildWithAiQuery(repo, new ValidateBuildQuery(repo, rules), optimisticAi);
    const result = await query.execute({ name: 'Sin video', cpuId: cpu.id });
    assert.equal(result.validation.isCompatible, false);
    assert.equal(result.aiEvaluation.scoreOutOf10, 4.5);
    assert.match(result.aiEvaluation.verdictSummary, /no dará imagen/);
    assert.equal(result.aiEvaluation.catalogRecommendations[0]?.category, 'GPU');
    assert.match(result.aiEvaluation.parael10?.recomendacion ?? '', /Agregá/);
  });
  it('documents the exact parael10 structure in BUILD_EVALUATOR_SYSTEM_PROMPT', () => {
    assert.ok(BUILD_EVALUATOR_SYSTEM_PROMPT.includes('"parael10"'));
    assert.ok(BUILD_EVALUATOR_SYSTEM_PROMPT.includes('"necesario": boolean'));
    assert.ok(BUILD_EVALUATOR_SYSTEM_PROMPT.includes('"recomendacion": string'));
  });

  it('includes actionable parael10 improvement in deterministic fallback when score < 10', async () => {
    const adapter = new GeminiBuildEvaluatorAdapter('');
    const ruleEngine = new GuardianAngelRuleEngine();
    const build = { name: 'Build Test', cpu: sampleCpu, gpu: sampleGpu };
    const validation = ruleEngine.validate(build);

    const evaluation = await adapter.evaluateCompleteBuild({
      build,
      validation,
      availableCatalog: [sampleCpu, sampleX3dCpu, sampleGpu],
    });

    assert.ok(evaluation.parael10);
    assert.equal(evaluation.parael10.necesario, true);
    assert.ok(evaluation.parael10.recomendacion.includes('AMD Ryzen 7 7800X3D'));
  });

  it('normalizes parael10 in EvaluateBuildWithAiQuery for 10/10 and missing LLM field', async () => {
    const ruleEngine = new GuardianAngelRuleEngine();
    const fakeRepo = {
      async findCatalog() {
        return [sampleCpu, sampleX3dCpu, sampleGpu];
      },
      async findById(id: string) {
        return [sampleCpu, sampleX3dCpu, sampleGpu].find((item) => item.id === id) ?? null;
      },
      async findByIds(ids: readonly string[]) {
        return [sampleCpu, sampleX3dCpu, sampleGpu].filter((item) => ids.includes(item.id));
      },
    } as unknown as HardwareRepositoryPort;

    const validateBuildQuery = new ValidateBuildQuery(fakeRepo, ruleEngine);

    const fakePerfectLlm: AiBuildEvaluatorPort = {
      async evaluateCompleteBuild(): Promise<BuildAiEvaluation> {
        return {
          scoreOutOf10: 10,
          tierLabel: 'Tope de Gama',
          verdictSummary: 'Equipo impecable.',
          gamingAndWorkloads: ['4K Ultra'],
          bottleneckAnalysis: 'Sin cuellos.',
          upgradeEase: 'AM5 vigente.',
          parael10: {
            necesario: true,
            recomendacion: 'Todo perfecto.',
          },
          catalogRecommendations: [],
        };
      },
      async generateMarketingTitles() {
        return [];
      },
    };

    const perfectQuery = new EvaluateBuildWithAiQuery(fakeRepo, validateBuildQuery, fakePerfectLlm);
    const perfectResult = await perfectQuery.execute({
      name: 'Perfect Build',
      cpuId: sampleCpu.id,
      gpuId: sampleGpu.id,
    });

    assert.equal(perfectResult.aiEvaluation.scoreOutOf10, 10);
    assert.deepEqual(perfectResult.aiEvaluation.parael10, {
      necesario: false,
      recomendacion: 'Todo perfecto.',
    });

    const fakeLegacyLlm: AiBuildEvaluatorPort = {
      async evaluateCompleteBuild(): Promise<BuildAiEvaluation> {
        return {
          scoreOutOf10: 8.5,
          tierLabel: 'Muy bueno',
          verdictSummary: 'Rinde sólido.',
          gamingAndWorkloads: ['1440p'],
          bottleneckAnalysis: 'CPU ligeramente conservador.',
          upgradeEase: 'AM5.',
          catalogRecommendations: [
            {
              category: 'CPU',
              recommendedComponentId: sampleX3dCpu.id,
              recommendedComponentName: sampleX3dCpu.name,
              priceUsd: sampleX3dCpu.priceUsd,
              reason: 'Más FPS mínimos.',
            },
          ],
        };
      },
      async generateMarketingTitles() {
        return [];
      },
    };

    const legacyQuery = new EvaluateBuildWithAiQuery(fakeRepo, validateBuildQuery, fakeLegacyLlm);
    const legacyResult = await legacyQuery.execute({
      name: 'Legacy Build',
      cpuId: sampleCpu.id,
      gpuId: sampleGpu.id,
    });

    assert.equal(legacyResult.aiEvaluation.parael10?.necesario, true);
    assert.ok(legacyResult.aiEvaluation.parael10?.recomendacion.includes('AMD Ryzen 7 7800X3D'));
  });

  it('respects silent clientBudgetReferenceUsd from wizard while keeping manual builds unlimited', async () => {
    assert.ok(BUILD_EVALUATOR_SYSTEM_PROMPT.includes('clientBudgetReferenceUsd'));

    const adapter = new GeminiBuildEvaluatorAdapter('');
    const ruleEngine = new GuardianAngelRuleEngine();
    const build = { name: 'Wizard Budget Rig', cpu: sampleCpu, gpu: sampleGpu };
    const validation = ruleEngine.validate(build);

    // Budget $800: upgrading $199 Ryzen 5 7600 to $399 7800X3D exceeds $800 reference (~$948)
    const budgetedEval = await adapter.evaluateCompleteBuild({
      build,
      validation,
      availableCatalog: [sampleCpu, sampleX3dCpu, sampleGpu],
      targetBudgetUsd: 800,
    });

    assert.equal(budgetedEval.catalogRecommendations.length, 0);
    assert.ok(budgetedEval.scoreOutOf10 >= 9.3);
    assert.equal(budgetedEval.verdictSummary.includes('800'), false);
    assert.equal(budgetedEval.parael10?.recomendacion.includes('800'), false);

    // Without targetBudgetUsd (manual builder): no budget cap, recommends 7800X3D
    const unlimitedEval = await adapter.evaluateCompleteBuild({
      build,
      validation,
      availableCatalog: [sampleCpu, sampleX3dCpu, sampleGpu],
    });

    assert.equal(unlimitedEval.catalogRecommendations[0]?.recommendedComponentId, sampleX3dCpu.id);
    assert.ok(unlimitedEval.scoreOutOf10 < budgetedEval.scoreOutOf10);
  });

  it('hydrates and forwards targetBudgetUsd through EvaluateBuildWithAiQuery', async () => {
    const ruleEngine = new GuardianAngelRuleEngine();
    let capturedBudget: number | null | undefined;
    const fakeRepo = {
      async findCatalog() {
        return [sampleCpu, sampleX3dCpu, sampleGpu];
      },
      async findById(id: string) {
        return [sampleCpu, sampleX3dCpu, sampleGpu].find((item) => item.id === id) ?? null;
      },
      async findByIds(ids: readonly string[]) {
        return [sampleCpu, sampleX3dCpu, sampleGpu].filter((item) => ids.includes(item.id));
      },
    } as unknown as HardwareRepositoryPort;

    const validateBuildQuery = new ValidateBuildQuery(fakeRepo, ruleEngine);
    const spyLlm: AiBuildEvaluatorPort = {
      async evaluateCompleteBuild(params): Promise<BuildAiEvaluation> {
        capturedBudget = params.targetBudgetUsd;
        return {
          scoreOutOf10: 9.2,
          tierLabel: 'Equilibrado',
          verdictSummary: 'Excelente elección.',
          gamingAndWorkloads: ['1440p'],
          bottleneckAnalysis: 'Sin cuellos.',
          upgradeEase: 'AM5.',
          catalogRecommendations: [],
        };
      },
      async generateMarketingTitles() {
        return [];
      },
    };

    const query = new EvaluateBuildWithAiQuery(fakeRepo, validateBuildQuery, spyLlm);
    const result = await query.execute({
      name: 'Wizard Rig',
      cpuId: sampleCpu.id,
      gpuId: sampleGpu.id,
      targetBudgetUsd: 950,
    });

    assert.equal(capturedBudget, 950);
    assert.equal(result.build.targetBudgetUsd, 950);
  });
});
