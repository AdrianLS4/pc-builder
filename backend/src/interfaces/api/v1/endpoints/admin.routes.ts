import { Hono } from 'hono';
import {
  SuggestSpecsRequestSchema,
  suggestProductSpecsWithAi,
} from '../../../../hardware/infrastructure/ai/spec-suggester.ts';
import { ExcelJsCatalogExtractor } from '../../../../hardware/infrastructure/excel/exceljs-extractor.ts';
import { buildRequestContainer } from '../../dependencies.ts';
import { type AppEnv, requireAdmin, requireAuth } from '../../middlewares/auth.middleware.ts';
import {
  adminSettingsRoutes,
  readExcelColumnMapping,
  resolveEffectiveGeminiApiKey,
} from './settings.routes.ts';
import {
  CreateAdminComponentSchema,
  UpdateAdminComponentSchema,
  generateFallbackSku,
  normalizeAdminComponentSpecs,
} from '../schemas/admin-component.schema.ts';

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use('*', requireAuth, requireAdmin);
adminRoutes.route('/settings', adminSettingsRoutes);

async function extractExcelBuffer(c: any): Promise<ArrayBuffer | { error: string; status: 400 }> {
  const contentType = c.req.header('Content-Type') ?? '';
  let buffer: ArrayBuffer;

  if (contentType.includes('multipart/form-data')) {
    const formData = await c.req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return { error: 'Se requiere un archivo bajo el campo "file".', status: 400 };
    }
    buffer = await file.arrayBuffer();
  } else {
    buffer = await c.req.arrayBuffer();
  }

  if (buffer.byteLength === 0) {
    return { error: 'El archivo Excel recibido está vacío.', status: 400 };
  }

  return buffer;
}

adminRoutes.post('/catalog/preview-excel-grid', async (c) => {
  const bufferOrError = await extractExcelBuffer(c);
  if ('error' in bufferOrError) {
    return c.json({ error: bufferOrError.error }, bufferOrError.status);
  }

  const extractor = new ExcelJsCatalogExtractor();
  const preview = await extractor.previewGridFromBuffer(bufferOrError, 10, 10);
  return c.json({ data: preview }, 200);
});

adminRoutes.post('/catalog/extract', async (c) => {
  const bufferOrError = await extractExcelBuffer(c);
  if ('error' in bufferOrError) {
    return c.json({ error: bufferOrError.error }, bufferOrError.status);
  }

  const { extractCatalogQuery } = c.get('container');
  const mapping = await readExcelColumnMapping(c.env);
  const extractionResult = await extractCatalogQuery.execute(bufferOrError, mapping);

  return c.json({ data: extractionResult }, 200);
});

adminRoutes.post('/catalog/classify-preview', async (c) => {
  const bufferOrError = await extractExcelBuffer(c);
  if ('error' in bufferOrError) {
    return c.json({ error: bufferOrError.error }, bufferOrError.status);
  }

  const { extractCatalogQuery, aiHardwareExtractor } = c.get('container');
  const mapping = await readExcelColumnMapping(c.env);
  const extractionResult = await extractCatalogQuery.execute(bufferOrError, mapping);

  // Take a representative sample from builder categories (up to 15 items)
  const sampleItems = extractionResult.items.slice(0, 15);
  const classified = await aiHardwareExtractor.extractComponentsFromCatalogItems(sampleItems);

  return c.json({
    data: {
      totalItemsInFile: extractionResult.items.length,
      sampleSize: sampleItems.length,
      classifiedComponents: classified,
    },
  }, 200);
});

adminRoutes.post('/catalog/analyze-excel', async (c) => {
  const bufferOrError = await extractExcelBuffer(c);
  if ('error' in bufferOrError) {
    return c.json({ error: bufferOrError.error }, bufferOrError.status);
  }

  const [mapping, activeGeminiKey] = await Promise.all([
    readExcelColumnMapping(c.env),
    resolveEffectiveGeminiApiKey(c.env),
  ]);
  const { analyzeCatalogExcelCommand } = buildRequestContainer(c.env, true, activeGeminiKey);
  const analysisResult = await analyzeCatalogExcelCommand.execute(bufferOrError, mapping);

  return c.json({ data: analysisResult }, 200);
});

adminRoutes.post('/catalog/commit-import', async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || !Array.isArray(body.components)) {
    return c.json({ error: 'Se requiere un arreglo de "components" para guardar.' }, 400);
  }

  const { commitCatalogImportCommand } = c.get('container');
  const result = await commitCatalogImportCommand.execute(body.components);

  return c.json({ data: result }, 200);
});

adminRoutes.post('/catalog/import-excel', async (c) => {
  const bufferOrError = await extractExcelBuffer(c);
  if ('error' in bufferOrError) {
    return c.json({ error: bufferOrError.error }, bufferOrError.status);
  }

  const { importCatalogExcelCommand } = c.get('container');
  const mapping = await readExcelColumnMapping(c.env);
  const summary = await importCatalogExcelCommand.execute(bufferOrError, mapping);

  return c.json({ data: summary }, 200);
});

adminRoutes.get('/catalog/components', async (c) => {
  const { hardwareRepository } = c.get('container');
  try {
    const items = await hardwareRepository.findCatalog({ includePeripherals: true });
    return c.json({ data: items }, 200);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error al obtener el catálogo administrativo.';
    return c.json({ error: message }, 500);
  }
});

adminRoutes.post('/catalog/suggest-specs', async (c) => {
  const rawBody = await c.req.json().catch(() => null);
  const parsed = SuggestSpecsRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? 'Faltan datos del producto para sugerir especificaciones.' },
      400,
    );
  }

  try {
    const activeGeminiKey = await resolveEffectiveGeminiApiKey(c.env);
    const suggestion = await suggestProductSpecsWithAi({
      apiKey: activeGeminiKey,
      request: parsed.data,
    });
    return c.json({ data: suggestion }, 200);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'No pudimos generar las especificaciones en este momento.';
    return c.json({ error: message }, 502);
  }
});

adminRoutes.post('/catalog/components', async (c) => {
  const rawBody = await c.req.json().catch(() => null);
  const parsed = CreateAdminComponentSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? 'Datos inválidos para crear el artículo.' },
      400,
    );
  }

  const input = parsed.data;
  const galleryImages = input.images && input.images.length > 0
    ? input.images
    : input.imageUrl
      ? [input.imageUrl]
      : undefined;
  const primaryImageUrl = galleryImages?.[0] ?? (input.imageUrl || undefined);
  const normalizedSpecs = normalizeAdminComponentSpecs(
    input.specs.category,
    input.specs as Record<string, unknown>,
    galleryImages,
  );

  const { hardwareRepository } = c.get('container');
  try {
    const created = await hardwareRepository.createComponent({
      sku: input.sku?.trim() || generateFallbackSku(input.brand, input.name),
      name: input.name,
      brand: input.brand,
      priceUsd: input.priceUsd,
      stock: input.stock,
      ...(primaryImageUrl ? { imageUrl: primaryImageUrl } : {}),
      specs: normalizedSpecs,
    });
    return c.json({ data: created }, 201);
  } catch (error) {
    const rawMsg = error instanceof Error ? error.message : 'Error al crear el artículo.';
    const message = rawMsg.includes('invalid input value for enum hardware_category')
      ? 'Falta aplicar la migración 0004_add_peripherals_and_gallery.sql en Supabase para habilitar la categoría PERIPHERAL.'
      : rawMsg;
    return c.json({ error: message }, 500);
  }
});

adminRoutes.patch('/catalog/components/:id', async (c) => {
  const componentId = c.req.param('id');
  const rawBody = await c.req.json().catch(() => null);
  const parsed = UpdateAdminComponentSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? 'Datos inválidos para actualizar el artículo.' },
      400,
    );
  }

  const input = parsed.data;
  const { hardwareRepository } = c.get('container');
  const galleryImages = input.images && input.images.length > 0 ? input.images : undefined;
  const primaryImageUrl = galleryImages?.[0] ?? input.imageUrl;

  try {
    const updated = await hardwareRepository.updateComponent(componentId, {
      ...(input.sku !== undefined ? { sku: input.sku } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.brand !== undefined ? { brand: input.brand } : {}),
      ...(input.priceUsd !== undefined ? { priceUsd: input.priceUsd } : {}),
      ...(input.stock !== undefined ? { stock: input.stock } : {}),
      ...(primaryImageUrl !== undefined ? { imageUrl: primaryImageUrl ?? '' } : {}),
      ...(input.specs !== undefined
        ? {
            specs: normalizeAdminComponentSpecs(
              input.specs.category,
              input.specs as Record<string, unknown>,
              galleryImages,
            ),
          }
        : {}),
    });

    if (!updated) {
      return c.json({ error: 'Artículo no encontrado.' }, 404);
    }

    return c.json({ data: updated }, 200);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error al actualizar el artículo.';
    return c.json({ error: message }, 500);
  }
});

adminRoutes.delete('/catalog/components/:id', async (c) => {
  const componentId = c.req.param('id');
  const { hardwareRepository } = c.get('container');

  try {
    const deleted = await hardwareRepository.deleteComponent(componentId);
    if (!deleted) {
      return c.json({ error: 'Artículo no encontrado.' }, 404);
    }
    return c.json({ data: { success: true, id: componentId } }, 200);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error al eliminar el artículo.';
    return c.json({ error: message }, 500);
  }
});

adminRoutes.patch('/catalog/components/:id/image', async (c) => {
  const componentId = c.req.param('id');
  const body = await c.req.json().catch(() => null);

  if (!body || typeof body.imageUrl !== 'string' || !body.imageUrl.trim()) {
    return c.json({ error: 'Se requiere el campo "imageUrl" con una URL válida.' }, 400);
  }

  const { hardwareRepository } = c.get('container');
  try {
    await hardwareRepository.updateComponentImage(componentId, body.imageUrl.trim());
    return c.json({
      data: {
        success: true,
        id: componentId,
        imageUrl: body.imageUrl.trim(),
      },
    }, 200);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error al actualizar la imagen del componente.';
    return c.json({ error: message }, 500);
  }
});
