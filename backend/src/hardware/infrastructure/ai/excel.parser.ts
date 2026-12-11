import * as XLSX from 'xlsx';
import type { RawSpreadsheetRow, SpreadsheetParserPort } from '../../domain/ports.ts';

export class InMemoryExcelParser implements SpreadsheetParserPort {
  public async parseBuffer(buffer: ArrayBuffer): Promise<readonly RawSpreadsheetRow[]> {
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return [];
    }

    const sheet = workbook.Sheets[firstSheetName];
    if (!sheet) {
      return [];
    }

    const jsonRows = XLSX.utils.sheet_to_json<Record<string, string | number | boolean | null>>(
      sheet,
      { defval: null },
    );

    return jsonRows.map((rawData, index) => ({
      rowNumber: index + 2,
      rawData,
    }));
  }
}
