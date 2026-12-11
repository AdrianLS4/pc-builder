import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import ExcelJS from 'exceljs';
import { ExcelJsCatalogExtractor } from './exceljs-extractor.ts';

describe('ExcelJsCatalogExtractor', () => {
  it('groups rows under dynamic category headers and skips non-product banners', async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Lista');

    sheet.addRow(['LISTA DE PRECIO AL MAYOR']);
    sheet.addRow(['DESCRIPCION', 'N-PARTE', 'MARCA', 'PRECIO']);
    sheet.addRow(['PROCESADORES AMD']);
    sheet.addRow(['PROCESADOR AMD RYZEN 5 7600X AM5', '100-100000593WOF', 'AMD', 185]);
    sheet.addRow(['TARJETAS MADRES']);
    sheet.addRow(['MOTHERBOARD MSI PRO B650-S WIFI AM5', 'PRO-B650-S', 'MSI', 175]);

    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    const extractor = new ExcelJsCatalogExtractor();
    const result = await extractor.extractFromBuffer(buffer);

    assert.equal(result.sections.length, 2);
    assert.equal(result.items.length, 2);
    assert.equal(result.sections[0]?.categoryHeader, 'PROCESADORES AMD');
    assert.equal(result.sections[0]?.items[0]?.priceUsd, 185);
    assert.equal(result.sections[1]?.categoryHeader, 'TARJETAS MADRES');
    assert.equal(result.sections[1]?.items[0]?.brand, 'MSI');
  });
});
