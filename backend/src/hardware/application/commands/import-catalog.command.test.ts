import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import ExcelJS from 'exceljs';
import type { HardwareComponent } from '../../domain/entities.ts';
import type { HardwareRepositoryPort } from '../../domain/ports.ts';
import { ExcelJsCatalogExtractor } from '../../infrastructure/excel/exceljs-extractor.ts';
import { GeminiHardwareExtractorAdapter } from '../../infrastructure/ai/llm.adapter.ts';
import {
  AnalyzeCatalogExcelCommand,
  CommitCatalogImportCommand,
  ImportCatalogExcelCommand,
} from './hardware.commands.ts';

function createInMemoryRepo(initial: HardwareComponent[] = []): HardwareRepositoryPort {
  const store = [...initial];
  return {
    async findCatalog() {
      return store;
    },
    async findByIds(ids) {
      return store.filter((c) => ids.includes(c.id));
    },
    async upsertManyComponents(components) {
      for (const comp of components) {
        const idx = store.findIndex((c) => c.sku === comp.sku);
        if (idx >= 0) store[idx] = comp;
        else store.push(comp);
      }
      return { upsertedCount: components.length };
    },
    async saveSharedBuild(sb) {
      return sb;
    },
    async updateSharedBuild() {
      return null;
    },
    async findSharedBuildByCode() {
      return null;
    },
    async updateComponentImage() {
      return true;
    },
    async createComponent(component) {
      const created: HardwareComponent = {
        ...component,
        id: `test-${store.length + 1}`,
      };
      store.push(created);
      return created;
    },
    async updateComponent(idOrSku, updates) {
      const idx = store.findIndex((c) => c.id === idOrSku || c.sku === idOrSku);
      if (idx < 0) return null;
      const updated: HardwareComponent = { ...store[idx]!, ...updates };
      store[idx] = updated;
      return updated;
    },
    async deleteComponent(idOrSku) {
      const idx = store.findIndex((c) => c.id === idOrSku || c.sku === idOrSku);
      if (idx < 0) return false;
      store.splice(idx, 1);
      return true;
    },
  };
}

describe('Import & Analyze Catalog Commands', () => {
  it('analyzes an Excel buffer, diffs against repository, and commits new components', async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Catálogo');
    sheet.addRow(['DESCRIPCION', 'N-PARTE', 'MARCA', 'PRECIO']);
    sheet.addRow(['PROCESADORES AMD']);
    sheet.addRow(['PROCESADOR AMD RYZEN 5 7600X AM5', '100-100000593WOF', 'AMD', 185]);
    const buffer = (await workbook.xlsx.writeBuffer()) as ArrayBuffer;

    const repo = createInMemoryRepo();
    const extractor = new ExcelJsCatalogExtractor();
    const ai = new GeminiHardwareExtractorAdapter('');

    const analyzeCmd = new AnalyzeCatalogExcelCommand(extractor, ai, repo);
    const analysis = await analyzeCmd.execute(buffer);

    assert.equal(analysis.summary.newCount, 1);
    assert.equal(analysis.items[0]?.component.specs.category, 'CPU');

    const commitCmd = new CommitCatalogImportCommand(repo);
    const commitResult = await commitCmd.execute(analysis.items.map((i) => i.component));
    assert.equal(commitResult.upsertedCount, 1);

    const importCmd = new ImportCatalogExcelCommand(extractor, ai, repo);
    const directResult = await importCmd.execute(buffer);
    assert.equal(directResult.totalComponentsExtracted, 1);
  });
});
