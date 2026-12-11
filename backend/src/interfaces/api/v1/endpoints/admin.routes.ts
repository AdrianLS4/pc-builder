import { Hono } from 'hono';
import { type AppEnv, requireAdmin, requireAuth } from '../../middlewares/auth.middleware.ts';

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use('*', requireAuth, requireAdmin);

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

adminRoutes.post('/catalog/extract', async (c) => {
  const bufferOrError = await extractExcelBuffer(c);
  if ('error' in bufferOrError) {
    return c.json({ error: bufferOrError.error }, bufferOrError.status);
  }

  const { extractCatalogQuery } = c.get('container');
  const extractionResult = await extractCatalogQuery.execute(bufferOrError);

  return c.json({ data: extractionResult }, 200);
});

adminRoutes.post('/catalog/classify-preview', async (c) => {
  const bufferOrError = await extractExcelBuffer(c);
  if ('error' in bufferOrError) {
    return c.json({ error: bufferOrError.error }, bufferOrError.status);
  }

  const { extractCatalogQuery, aiHardwareExtractor } = c.get('container');
  const extractionResult = await extractCatalogQuery.execute(bufferOrError);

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

  const { analyzeCatalogExcelCommand } = c.get('container');
  const analysisResult = await analyzeCatalogExcelCommand.execute(bufferOrError);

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
  const summary = await importCatalogExcelCommand.execute(bufferOrError);

  return c.json({ data: summary }, 200);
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
