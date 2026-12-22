import type {
  CatalogExtractionResult,
  ExcelCatalogExtractorPort,
} from '../../domain/ports.ts';

export class ExtractCatalogQuery {
  public constructor(private readonly extractor: ExcelCatalogExtractorPort) {}

  public async execute(
    buffer: ArrayBuffer | Uint8Array,
    mapping?: import('../../domain/ports.ts').ExcelColumnMapping,
  ): Promise<CatalogExtractionResult> {
    return this.extractor.extractFromBuffer(buffer, mapping);
  }
}
