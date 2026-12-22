import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { buildRequestContainer } from '../../dependencies.ts';
import type { AppEnv } from '../../middlewares/auth.middleware.ts';
import { resolveEffectiveGeminiApiKey } from './settings.routes.ts';
import {
  BuildSelectionRequestSchema,
  CatalogQuerySchema,
  UpdateBuildRequestSchema,
  WizardTitlesRequestSchema,
} from '../schemas/hardware.schema.ts';

export const hardwareRoutes = new Hono<AppEnv>();

hardwareRoutes.get('/catalog', zValidator('query', CatalogQuerySchema), async (c) => {
  const filter = c.req.valid('query');
  const { getCatalogQuery } = c.get('container');
  const items = await getCatalogQuery.execute({
    ...(filter.category ? { category: filter.category } : {}),
    ...(filter.brand ? { brand: filter.brand } : {}),
    ...(filter.minPriceUsd !== undefined ? { minPriceUsd: filter.minPriceUsd } : {}),
    ...(filter.maxPriceUsd !== undefined ? { maxPriceUsd: filter.maxPriceUsd } : {}),
    ...(filter.inStockOnly !== undefined ? { inStockOnly: filter.inStockOnly } : {}),
    ...(filter.includePeripherals !== undefined
      ? { includePeripherals: filter.includePeripherals }
      : {}),
  });

  return c.json({ data: items, count: items.length });
});

hardwareRoutes.post(
  '/builds/validate',
  zValidator('json', BuildSelectionRequestSchema),
  async (c) => {
    const payload = c.req.valid('json');
    const { validateBuildQuery } = c.get('container');
    const result = await validateBuildQuery.execute({
      name: payload.name,
      ...(payload.targetBudgetUsd !== undefined
        ? { targetBudgetUsd: payload.targetBudgetUsd }
        : {}),
      ...(payload.cpuId ? { cpuId: payload.cpuId } : {}),
      ...(payload.motherboardId ? { motherboardId: payload.motherboardId } : {}),
      ...(payload.ramIds ? { ramIds: payload.ramIds } : {}),
      ...(payload.gpuId ? { gpuId: payload.gpuId } : {}),
      ...(payload.storageIds ? { storageIds: payload.storageIds } : {}),
      ...(payload.psuId ? { psuId: payload.psuId } : {}),
      ...(payload.caseId ? { caseId: payload.caseId } : {}),
      ...(payload.coolerId ? { coolerId: payload.coolerId } : {}),
    });

    return c.json({ data: result });
  },
);

hardwareRoutes.post(
  '/builds/evaluate-ai',
  zValidator('json', BuildSelectionRequestSchema),
  async (c) => {
    const payload = c.req.valid('json');
    const activeGeminiKey = await resolveEffectiveGeminiApiKey(c.env);
    const { evaluateBuildWithAiQuery } = buildRequestContainer(c.env, false, activeGeminiKey);
    const result = await evaluateBuildWithAiQuery.execute({
      name: payload.name,
      includeAssemblyService: payload.includeAssemblyService,
      ...(payload.targetBudgetUsd !== undefined
        ? { targetBudgetUsd: payload.targetBudgetUsd }
        : {}),
      ...(payload.cpuId ? { cpuId: payload.cpuId } : {}),
      ...(payload.motherboardId ? { motherboardId: payload.motherboardId } : {}),
      ...(payload.ramIds ? { ramIds: payload.ramIds } : {}),
      ...(payload.gpuId ? { gpuId: payload.gpuId } : {}),
      ...(payload.storageIds ? { storageIds: payload.storageIds } : {}),
      ...(payload.psuId ? { psuId: payload.psuId } : {}),
      ...(payload.caseId ? { caseId: payload.caseId } : {}),
      ...(payload.coolerId ? { coolerId: payload.coolerId } : {}),
    });

    return c.json({ data: result });
  },
);

hardwareRoutes.post(
  '/wizard/titles',
  zValidator('json', WizardTitlesRequestSchema),
  async (c) => {
    const { builds, userAnswers } = c.req.valid('json');
    const activeGeminiKey = await resolveEffectiveGeminiApiKey(c.env);
    const { aiBuildEvaluator } = buildRequestContainer(c.env, false, activeGeminiKey);
    const titles = await aiBuildEvaluator.generateMarketingTitles(builds, userAnswers);
    return c.json({ data: titles });
  },
);

hardwareRoutes.post(
  '/builds/share',
  zValidator('json', BuildSelectionRequestSchema),
  async (c) => {
    const payload = c.req.valid('json');
    const activeGeminiKey = await resolveEffectiveGeminiApiKey(c.env);
    const { shareBuildCommand } = buildRequestContainer(c.env, false, activeGeminiKey);
    const result = await shareBuildCommand.execute({
      name: payload.name,
      includeAssemblyService: payload.includeAssemblyService,
      ...(payload.targetBudgetUsd !== undefined
        ? { targetBudgetUsd: payload.targetBudgetUsd }
        : {}),
      ...(payload.cpuId ? { cpuId: payload.cpuId } : {}),
      ...(payload.motherboardId ? { motherboardId: payload.motherboardId } : {}),
      ...(payload.ramIds ? { ramIds: payload.ramIds } : {}),
      ...(payload.gpuId ? { gpuId: payload.gpuId } : {}),
      ...(payload.storageIds ? { storageIds: payload.storageIds } : {}),
      ...(payload.psuId ? { psuId: payload.psuId } : {}),
      ...(payload.caseId ? { caseId: payload.caseId } : {}),
      ...(payload.coolerId ? { coolerId: payload.coolerId } : {}),
    });

    return c.json({ data: result }, 201);
  },
);

hardwareRoutes.get('/builds/:code', async (c) => {
  const code = c.req.param('code');
  const { getBuildByCodeQuery } = c.get('container');
  const sharedBuild = await getBuildByCodeQuery.execute(code);

  if (!sharedBuild) {
    return c.json({ error: `No se encontró ningún ensamble con el código ${code}.` }, 404);
  }

  return c.json({ data: sharedBuild });
});

hardwareRoutes.patch(
  '/builds/:code',
  zValidator('json', UpdateBuildRequestSchema),
  async (c) => {
    const code = c.req.param('code');
    const payload = c.req.valid('json');
    const activeGeminiKey = await resolveEffectiveGeminiApiKey(c.env);
    const { updateSharedBuildCommand } = buildRequestContainer(c.env, false, activeGeminiKey);

    const updated = await updateSharedBuildCommand.execute({
      shareCode: code,
      ...(payload.name !== undefined ? { name: payload.name } : {}),
      ...(payload.priceBuildEnsamble !== undefined ? { priceBuildEnsamble: payload.priceBuildEnsamble } : {}),
      ...(payload.includeAssemblyService !== undefined ? { includeAssemblyService: payload.includeAssemblyService } : {}),
      ...(payload.targetBudgetUsd !== undefined ? { targetBudgetUsd: payload.targetBudgetUsd } : {}),
      ...(payload.cpuId !== undefined ? { cpuId: payload.cpuId } : {}),
      ...(payload.motherboardId !== undefined ? { motherboardId: payload.motherboardId } : {}),
      ...(payload.ramIds !== undefined ? { ramIds: payload.ramIds } : {}),
      ...(payload.gpuId !== undefined ? { gpuId: payload.gpuId } : {}),
      ...(payload.storageIds !== undefined ? { storageIds: payload.storageIds } : {}),
      ...(payload.psuId !== undefined ? { psuId: payload.psuId } : {}),
      ...(payload.caseId !== undefined ? { caseId: payload.caseId } : {}),
      ...(payload.coolerId !== undefined ? { coolerId: payload.coolerId } : {}),
    });

    if (!updated) {
      return c.json({ error: `No se encontró ningún ensamble con el código ${code}.` }, 404);
    }

    return c.json({ data: updated });
  },
);
