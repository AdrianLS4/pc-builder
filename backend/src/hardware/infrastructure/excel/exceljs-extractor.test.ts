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

  it('always picks the FIRST price column when the Excel has two price columns', async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Lista');

    sheet.addRow(['DESCRIPCION', 'SKU', 'MARCA', 'PRECIO', 'PRECIO 2']);
    sheet.addRow(['GPU RTX 4060 8GB', 'RTX4060', 'ASUS', 299, 349]);

    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    const extractor = new ExcelJsCatalogExtractor();
    const result = await extractor.extractFromBuffer(buffer);

    assert.equal(result.items.length, 1);
    assert.equal(result.items[0]?.priceUsd, 299);
  });

  it('respects explicit manual Excel column mapping configured by admin', async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Lista');

    sheet.addRow(['ID', 'PRODUCTO', 'MARCA', 'PRECIO VIEJO', 'PRECIO REAL']);
    sheet.addRow(['001', 'MONITOR LG 27 IPS', 'LG', 120, 215]);

    const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
    const extractor = new ExcelJsCatalogExtractor();
    const result = await extractor.extractFromBuffer(buffer, {
      mode: 'manual',
      nameCol: 'B',
      skuCol: 'A',
      brandCol: 'C',
      priceCol: 'E',
      imageCol: '',
    });

    assert.equal(result.items.length, 1);
    assert.equal(result.items[0]?.description, 'MONITOR LG 27 IPS');
    assert.equal(result.items[0]?.priceUsd, 215);
    assert.equal(result.items[0]?.brand, 'LG');
  });
});
