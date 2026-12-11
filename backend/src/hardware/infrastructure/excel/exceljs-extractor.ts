import ExcelJS from 'exceljs';
import type {
  CatalogExtractionResult,
  ExcelCatalogExtractorPort,
  ExtractedCatalogItem,
  ExtractedCatalogSection,
} from '../../domain/ports.ts';

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    if ('text' in value && typeof value.text === 'string') return value.text.trim();
    if ('richText' in value && Array.isArray(value.richText)) {
      return value.richText.map((r) => r.text).join('').trim();
    }
    if ('result' in value && value.result !== undefined) {
      return cellToString(value.result as ExcelJS.CellValue);
    }
    if ('hyperlink' in value && typeof value.hyperlink === 'string') {
      return value.hyperlink.trim();
    }
  }
  return '';
}

function parseNumericPrice(raw: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[$,\s]/g, '');
  if (!/^\d+(?:\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function isBannerOrColumnHeader(textUpper: string): boolean {
  return (
    /LISTA\s+DE\s+PRECIO|ADMINISTRACION@|TELEFONO|WHATSAPP|CORREO/i.test(textUpper) ||
    /^DESCRIPCI[OÓ]N\b|^PRODUCTO\b|^ART[IÍ]CULO\b/i.test(textUpper)
  );
}

/**
 * Extracts structured sections and product rows from wholesale supplier Excel workbooks.
 */
export class ExcelJsCatalogExtractor implements ExcelCatalogExtractorPort {
  public async extractFromBuffer(
    buffer: ArrayBuffer | Uint8Array,
  ): Promise<CatalogExtractionResult> {
    const workbook = new ExcelJS.Workbook();
    const binaryData =
      buffer instanceof Uint8Array
        ? Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength)
        : Buffer.from(buffer);

    await workbook.xlsx.load(binaryData as unknown as ArrayBuffer);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return {
        totalRowsScanned: 0,
        sections: [],
        items: [],
        unrecognizedRowsCount: 0,
      };
    }

    // Index embedded worksheet images by 1-based row number
    const rowToImageDataUrl = new Map<number, string>();
    try {
      const images = worksheet.getImages();
      for (const img of images) {
        const media = workbook.getImage(Number(img.imageId));
        if (media && media.buffer) {
          const rowIdx = Math.floor(img.range.tl.nativeRow) + 1;
          const ext = media.extension || 'png';
          const base64 = Buffer.from(media.buffer).toString('base64');
          rowToImageDataUrl.set(rowIdx, `data:image/${ext};base64,${base64}`);
        }
      }
    } catch {
      // Ignore image extraction failures in minimal environments
    }

    const headersByCol = new Map<number, string>();
    let descCol = 1;
    let partCol = 2;
    let brandCol = 3;
    let priceCol = 4;
    let secondaryPriceCol = 5;
    let imageCol = 7;

    let currentCategoryHeader = 'GENERAL';
    const sectionOrder: string[] = [];
    const sectionMap = new Map<string, ExtractedCatalogItem[]>();
    const allItems: ExtractedCatalogItem[] = [];

    let totalRowsScanned = 0;
    let unrecognizedRowsCount = 0;

    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      totalRowsScanned += 1;

      const values: string[] = [];
      const maxCols = Math.max(row.cellCount, 8);
      for (let col = 1; col <= maxCols; col++) {
        values[col] = cellToString(row.getCell(col).value);
      }

      const nonEmptyCols = values
        .map((val, col) => ({ col, val }))
        .filter((entry) => entry.col >= 1 && entry.val.length > 0);

      if (nonEmptyCols.length === 0) {
        return;
      }

      const firstColText = values[descCol] || nonEmptyCols[0]?.val || '';
      const firstColUpper = firstColText.toUpperCase();

      // Detect column header row dynamically
      if (
        values.some((v) => /^DESCRIPCI[OÓ]N$/i.test(v)) &&
        values.some((v) => /^PRECIO$/i.test(v))
      ) {
        for (let col = 1; col < values.length; col++) {
          const hdr = (values[col] || '').toUpperCase();
          if (!hdr) continue;
          headersByCol.set(col, hdr);
          if (/DESCRIPCI[OÓ]N|PRODUCTO/.test(hdr)) descCol = col;
          else if (/N-?PARTE|SKU|CODIGO/.test(hdr)) partCol = col;
          else if (/MARCA/.test(hdr)) brandCol = col;
          else if (/^PRECIO$/.test(hdr)) {
            priceCol = col;
            secondaryPriceCol = col + 1;
          } else if (/IMAGEN/.test(hdr)) imageCol = col;
        }
        return;
      }

      if (isBannerOrColumnHeader(firstColUpper) && !parseNumericPrice(values[priceCol] || '')) {
        unrecognizedRowsCount += 1;
        return;
      }

      const primaryPrice = parseNumericPrice(values[priceCol] || '');
      const fallbackPrice =
        primaryPrice ?? parseNumericPrice(values[secondaryPriceCol] || '');

      // Section header detection: text in first col and no positive price in price columns
      if (firstColText && fallbackPrice === null) {
        // Also check if an embedded URL/contact line slipped in
        if (firstColText.includes('@') || /^https?:\/\//i.test(firstColText)) {
          unrecognizedRowsCount += 1;
          return;
        }
        currentCategoryHeader = firstColText.replace(/\s+/g, ' ').trim();
        if (!sectionMap.has(currentCategoryHeader)) {
          sectionMap.set(currentCategoryHeader, []);
          sectionOrder.push(currentCategoryHeader);
        }
        return;
      }

      if (!firstColText || fallbackPrice === null) {
        unrecognizedRowsCount += 1;
        return;
      }

      const rawData: Record<string, unknown> = {};
      for (let col = 1; col < values.length; col++) {
        const val = values[col];
        if (!val) continue;
        const key = headersByCol.get(col) || `col_${col}`;
        rawData[key] = val;
      }

      const brandVal = values[brandCol]?.trim() || null;
      const cellImageText = values[imageCol]?.trim() || '';
      const imageUrl =
        rowToImageDataUrl.get(rowNumber) ??
        (/^https?:\/\//i.test(cellImageText) ? cellImageText : null);

      const item: ExtractedCatalogItem = {
        rowNumber,
        categoryHeader: currentCategoryHeader,
        description: firstColText.replace(/\s+/g, ' ').trim(),
        brand: brandVal,
        priceUsd: fallbackPrice,
        imageUrl,
        rawData: {
          ...rawData,
          ...(values[partCol] ? { partNumber: values[partCol] } : {}),
        },
      };

      if (!sectionMap.has(currentCategoryHeader)) {
        sectionMap.set(currentCategoryHeader, []);
        sectionOrder.push(currentCategoryHeader);
      }
      sectionMap.get(currentCategoryHeader)!.push(item);
      allItems.push(item);
    });

    const sections: ExtractedCatalogSection[] = sectionOrder
      .map((header) => ({
        categoryHeader: header,
        items: sectionMap.get(header) ?? [],
      }))
      .filter((s) => s.items.length > 0);

    return {
      totalRowsScanned,
      sections,
      items: allItems,
      unrecognizedRowsCount,
    };
  }
}
