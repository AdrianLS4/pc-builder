import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import ExcelJS from 'exceljs';
import { ExcelJsCatalogExtractor } from '../../infrastructure/excel/exceljs-extractor.ts';
import { ExtractCatalogQuery } from './extract-catalog.query.ts';

describe('ExtractCatalogQuery', () => {
  it('delegates Excel buffer parsing to ExcelCatalogExtractorPort', async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Hoja1');
    sheet.addRow(['DESCRIPCION', 'N-PARTE', 'MARCA', 'PRECIO']);
    sheet.addRow(['TARJETAS GRAFICAS']);
    sheet.addRow(['TARJETA GRAFICA MSI RTX 5060TI 16GB', 'RTX5060TI', 'MSI', 880]);

    const buffer = (await workbook.xlsx.writeBuffer()) as ArrayBuffer;
    const query = new ExtractCatalogQuery(new ExcelJsCatalogExtractor());
    const result = await query.execute(buffer);

    assert.equal(result.sections.length, 1);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0]?.priceUsd, 880);
  });
});
