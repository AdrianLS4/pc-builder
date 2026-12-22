import type { HardwareComponent, MotherboardSpecs, PCBuild } from '../../domain/entities.ts';
import type {
  AiBuildEvaluatorPort,
  AiHardwareExtractorPort,
  BuildMarketingCopyItem,
  BuildMarketingInputItem,
  BuildValidationReport,
  ExtractedCatalogItem,
  RawSpreadsheetRow,
  WizardUserAnswersInput,
} from '../../domain/ports.ts';
import type {
  BuildAiEvaluation,
  BuildAiParaEl10,
  CatalogSwapRecommendation,
  ComponentCategory,
} from '../../domain/value-objects.ts';
import {
  BUILD_EVALUATOR_SYSTEM_PROMPT,
  HARDWARE_EXTRACTION_SYSTEM_PROMPT,
  WIZARD_MARKETING_BATCH_SYSTEM_PROMPT,
} from './prompts.ts';
import { getGraphicsCapability } from '../../domain/graphics-capability.ts';

function stripJsonCodeFences(rawText: string): string {
  const trimmed = rawText.trim();
  if (!trimmed.startsWith('```')) {
    return trimmed;
  }
  return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
}

const DEFAULT_GEMINI_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
] as const;

async function callGeminiWithFallback(params: {
  readonly apiKey: string;
  readonly systemPrompt: string;
  readonly userJson: string;
  readonly temperature: number;
  readonly models?: readonly string[];
}): Promise<string> {
  const modelsToTry = params.models ?? DEFAULT_GEMINI_MODELS;
  let lastError = 'Sin respuesta de Gemini API';

  for (const model of modelsToTry) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-goog-api-key': params.apiKey,
        },
        signal: AbortSignal.timeout(18_000),
        body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: params.systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: params.userJson }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: params.temperature,
        },
      }),
      });
    } catch (err) {
      lastError = `Timeout o red en Gemini (${model}): ${err instanceof Error ? err.message : String(err)}`;
      continue;
    }

    if (response.ok) {
      const payload = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        return rawText;
      }
    } else {
      lastError = `Error en Gemini (${model} -> ${response.status}): ${await response.text()}`;
    }
  }

  throw new Error(lastError);
}

const VALID_BUILDER_CATEGORIES: ReadonlySet<string> = new Set([
  'CPU',
  'MOTHERBOARD',
  'RAM',
  'GPU',
  'STORAGE',
  'PSU',
  'CASE',
  'COOLER',
]);

const CASE_FAN_DECORATIVE_REGEX =
  /^VENTILADOR\b|PARA\s+CASE\b|^KIT\s+FAN\b|\b3\s*FAN\s*\+\s*CONTROLADOR|\bRF\s*120\b/i;

function isLiquidCoolerDescription(descUpper: string): boolean {
  if (/^FAN\s+COOLER\b|\bTORRE\b/i.test(descUpper)) {
    return false;
  }
  return /REFRIGERACION\s+LIQUIDA|LIQUID|WATERCOOLER|EFRIADOR\s+LIQUIDO|ENFRIADOR\s+LIQUIDO|\b(?:240|360)\s*M[LM]\b|\bRADIATOR\b|\bGL360\b|\b360L\b/i.test(
    descUpper,
  );
}

export class GeminiHardwareExtractorAdapter implements AiHardwareExtractorPort {
  public constructor(
    private readonly apiKey: string,
    private readonly models: readonly string[] = DEFAULT_GEMINI_MODELS,
  ) {}

  public async extractComponentsFromCatalogItems(
    items: readonly ExtractedCatalogItem[],
  ): Promise<readonly HardwareComponent[]> {
    if (items.length === 0) {
      return [];
    }

    const payload = items.map((it) => {
      let partNumber: string | null = null;
      for (const [k, v] of Object.entries(it.rawData)) {
        if (/n[-_]?parte|sku|mpn|c[oó]digo|partNumber/i.test(k) && typeof v === 'string' && v.trim().length > 0) {
          partNumber = v.trim();
          break;
        }
      }

      return {
        rowNumber: it.rowNumber,
        categoryHeader: it.categoryHeader,
        description: it.description,
        brand: it.brand,
        partNumber,
        priceUsd: it.priceUsd,
        imageUrl: it.imageUrl,
      };
    });

    const deterministicItems = this.extractDeterministically(items);

    if (this.apiKey && this.apiKey.trim().length > 0) {
      try {
        const rawText = await callGeminiWithFallback({
          apiKey: this.apiKey,
          systemPrompt: HARDWARE_EXTRACTION_SYSTEM_PROMPT,
          userJson: JSON.stringify(payload),
          temperature: 0.1,
          models: this.models,
        });

        const parsed = this.parseAndValidateResponse(rawText);
        if (parsed.length > 0) {
          return this.mergeAiWithDeterministicBatch(parsed, deterministicItems);
        }
      } catch {
        // Fallback to deterministic spec extraction if Gemini quota/network fails
      }
    }

    return deterministicItems;
  }

  private mergeAiWithDeterministicBatch(
    aiItems: readonly HardwareComponent[],
    deterministicItems: readonly HardwareComponent[],
  ): readonly HardwareComponent[] {
    if (deterministicItems.length === 0) {
      return aiItems;
    }

    const aiByNormName = new Map<string, HardwareComponent>();
    const aiByNormSku = new Map<string, HardwareComponent>();

    for (const aiComp of aiItems) {
      aiByNormName.set(aiComp.name.trim().toUpperCase().replace(/\s+/g, ' '), aiComp);
      aiByNormSku.set(aiComp.sku.trim().toUpperCase(), aiComp);
    }

    const merged: HardwareComponent[] = [];
    const usedSkus = new Set<string>();

    for (const detComp of deterministicItems) {
      const normName = detComp.name.trim().toUpperCase().replace(/\s+/g, ' ');
      const normSku = detComp.sku.trim().toUpperCase();
      const aiMatch = aiByNormName.get(normName) ?? aiByNormSku.get(normSku);

      let finalSku = detComp.sku;
      if (usedSkus.has(finalSku.toUpperCase())) {
        finalSku = this.generateFallbackSku(detComp.brand, detComp.name);
      }
      usedSkus.add(finalSku.toUpperCase());

      if (aiMatch && aiMatch.specs.category === detComp.specs.category) {
        const combinedSpecs = {
          ...detComp.specs,
          ...aiMatch.specs,
          category: detComp.specs.category,
        } as Record<string, unknown>;
        if (detComp.specs.category === 'CPU') {
          const capability = getGraphicsCapability(detComp.name, combinedSpecs.hasIntegratedGraphics === false ? false : undefined);
          if (capability === 'unverified') delete combinedSpecs.hasIntegratedGraphics;
          else combinedSpecs.hasIntegratedGraphics = capability === 'integrated';
        }
        merged.push({
          ...detComp,
          specs: combinedSpecs as unknown as HardwareComponent['specs'],
          sku: finalSku,
          priceUsd: detComp.priceUsd,
          ...(detComp.imageUrl ? { imageUrl: detComp.imageUrl } : {}),
        });
      } else {
        merged.push({
          ...detComp,
          sku: finalSku,
        });
      }
    }

    return merged;
  }

  public async extractComponentsFromRows(
    rows: readonly RawSpreadsheetRow[],
  ): Promise<readonly HardwareComponent[]> {
    if (rows.length === 0) {
      return [];
    }

    const rawText = await callGeminiWithFallback({
      apiKey: this.apiKey,
      systemPrompt: HARDWARE_EXTRACTION_SYSTEM_PROMPT,
      userJson: JSON.stringify(rows),
      temperature: 0.1,
      models: this.models,
    });

    return this.parseAndValidateResponse(rawText);
  }

  public parseAndValidateResponse(rawText: string): readonly HardwareComponent[] {
    let cleanJson = rawText.trim();
    if (cleanJson.startsWith('```')) {
      cleanJson = cleanJson.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
    }

    const arrayMatch = cleanJson.match(/\[\s*\{[\s\S]*\}\s*\]/);
    if (arrayMatch) {
      cleanJson = arrayMatch[0];
    }

    let parsedList: unknown;
    try {
      parsedList = JSON.parse(cleanJson);
    } catch (err) {
      throw new Error(
        `Error al parsear respuesta JSON de IA: ${(err as Error).message}\nContenido recibido: ${cleanJson.slice(0, 300)}`,
      );
    }

    if (!Array.isArray(parsedList)) {
      return [];
    }

    const results: HardwareComponent[] = [];

    for (const rawItem of parsedList) {
      if (!rawItem || typeof rawItem !== 'object') continue;

      const item = rawItem as Record<string, any>;
      const specs = item.specs;

      if (!specs || typeof specs !== 'object') continue;
      const category = specs.category;
      if (!VALID_BUILDER_CATEGORIES.has(category)) continue;

      const name = String(item.name || '').trim();
      if (!name) continue;

      if (CASE_FAN_DECORATIVE_REGEX.test(name)) {
        continue;
      }

      let normalizedSpecs = specs;
      if (/^(?:CASE|CASER|CASE-BK|HYTE\s+Y70)\b/i.test(name) && specs.category !== 'CASE') {
        const nameUpper = name.toUpperCase();
        const supportedFormFactors: readonly ('E-ATX' | 'ATX' | 'Micro-ATX' | 'Mini-ITX')[] =
          /EATX/i.test(nameUpper)
            ? ['E-ATX', 'ATX', 'Micro-ATX', 'Mini-ITX']
            : /MICRO[\s-]*ATX|M-ATX/i.test(nameUpper) &&
                !/\bATX\b/i.test(nameUpper.replace(/MICRO[\s-]*ATX|M-ATX/gi, ''))
              ? ['Micro-ATX', 'Mini-ITX']
              : ['ATX', 'Micro-ATX', 'Mini-ITX'];
        normalizedSpecs = {
          category: 'CASE',
          supportedFormFactors,
          maxGpuLengthMm: 360,
          maxCoolerHeightMm: 165,
        };
      } else if (normalizedSpecs.category === 'COOLER') {
        const isLiquidAio = isLiquidCoolerDescription(name.toUpperCase());
        normalizedSpecs = {
          ...normalizedSpecs,
          isLiquidAio,
          heightMm: isLiquidAio ? 52 : 155,
        };
      } else if (normalizedSpecs.category === 'CPU') {
        const capability = getGraphicsCapability(name, specs.hasIntegratedGraphics === false ? false : undefined);
        normalizedSpecs = { ...normalizedSpecs };
        if (capability === 'unverified') delete normalizedSpecs.hasIntegratedGraphics;
        else normalizedSpecs.hasIntegratedGraphics = capability === 'integrated';
      }

      const brand = String(item.brand || 'GENERIC').trim();
      const priceUsd =
        typeof item.priceUsd === 'number' && item.priceUsd > 0
          ? Number(item.priceUsd.toFixed(2))
          : 0;
      const stock =
        typeof item.stock === 'number' && item.stock >= 0 ? Math.floor(item.stock) : 10;
      const imageUrl =
        typeof item.imageUrl === 'string' && item.imageUrl.length > 0 ? item.imageUrl : undefined;

      let sku = String(item.sku || '').trim();
      if (!sku) {
        sku = this.generateFallbackSku(brand, name);
      }

      let id = String(item.id || '').trim();
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(id)) {
        id = crypto.randomUUID();
      }

      results.push({
        id,
        sku,
        name,
        brand,
        priceUsd,
        stock,
        ...(imageUrl ? { imageUrl } : {}),
        specs: normalizedSpecs,
      });
    }

    return results;
  }

  public extractDeterministically(
    items: readonly ExtractedCatalogItem[],
  ): readonly HardwareComponent[] {
    const results: HardwareComponent[] = [];
    const seenPartNumberToDesc = new Map<string, string>();

    for (const it of items) {
      const catHeader = it.categoryHeader.toUpperCase();
      const desc = it.description.trim();
      const descUpper = desc.toUpperCase();

      if (
        /LAPTOP|TABLET|MONITOR|CPU REFURBISHED|^CPU$|ACCESORIOS/i.test(catHeader) ||
        CASE_FAN_DECORATIVE_REGEX.test(descUpper) ||
        /SODIMM|LAPTOP|TABLET|MONITOR|MOUSE|TECLADO|SILLA|MESA|UPS|REGULADOR|TELEFONO|IPHONE|PS5|HALO|WHOLE HOME WIFI/i.test(
          descUpper,
        )
      ) {
        continue;
      }

      let category: ComponentCategory | null = null;
      if (/^CASE\b|GABINETE|CHASIS/i.test(catHeader) || /^(?:CASE|CASER|CASE-BK|HYTE\s+Y70)\b/i.test(descUpper)) {
        category = 'CASE';
      } else if (/PROCESADOR/i.test(catHeader) || /^PROCESADOR\b/i.test(descUpper)) {
        category = 'CPU';
      } else if (/TARJETAS MADRES/i.test(catHeader) || /^(?:MOTHERBOARD|MOTHEBOARD)\b/i.test(descUpper)) {
        category = 'MOTHERBOARD';
      } else if (/MEMORIAS RAM PC/i.test(catHeader) || /^MEMORIA RAM\b/i.test(descUpper)) {
        category = 'RAM';
      } else if (/DISCOS/i.test(catHeader) || /^DISCO\s+(?:M\.2|SOLIDO)\b/i.test(descUpper)) {
        category = 'STORAGE';
      } else if (/FUENTES DE PODER/i.test(catHeader) || /^FUENTE\b/i.test(descUpper)) {
        category = 'PSU';
      } else if (/TARJETAS GRAFICAS/i.test(catHeader) || /^TARJERTA? GRAFICA\b/i.test(descUpper)) {
        category = 'GPU';
      } else if (
        /REFRIGERACION|FAN COOLER/i.test(catHeader) ||
        /^(?:REFRIGERACION|FAN COOLER|KIT FAN|EFRIADOR|ENFRIADOR|VENTILADOR)\b/i.test(descUpper)
      ) {
        category = 'COOLER';
      }

      if (!category) continue;

      let partNumber = '';
      for (const [k, v] of Object.entries(it.rawData)) {
        if (/n[-_]?parte|sku|mpn|c[oó]digo|partNumber|col_2/i.test(k) && typeof v === 'string' && v.trim()) {
          partNumber = v.trim();
          break;
        }
      }

      const brand = (it.brand || partNumber || 'GENERIC').trim();
      const normPart = partNumber.toUpperCase();
      let usePartNumber =
        Boolean(partNumber) &&
        normPart !== brand.toUpperCase() &&
        normPart !== descUpper;

      if (usePartNumber) {
        const prevDesc = seenPartNumberToDesc.get(normPart);
        if (prevDesc && prevDesc !== descUpper) {
          usePartNumber = false;
        } else {
          seenPartNumberToDesc.set(normPart, descUpper);
        }
      }

      const sku = usePartNumber ? partNumber : this.generateFallbackSku(brand, desc);
      const id = crypto.randomUUID();
      const priceUsd = Number(it.priceUsd.toFixed(2));
      const stock = 10;

      if (category === 'CPU') {
        const socket = /AM5|7600|7700|8400|8500G|8600G|8700G|9600X|9700X|9900X|9950/i.test(descUpper)
          ? 'AM5'
          : /AM4|5700G|5600/i.test(descUpper)
            ? 'AM4'
            : /ULTRA\s*[579]|285K|1851/i.test(descUpper)
              ? 'LGA1851'
              : /12400|12700|12900|13400|14400|14600|14700|1700/i.test(descUpper)
                ? 'LGA1700'
                : 'LGA1151';

        const supportedRam: readonly ('DDR4' | 'DDR5')[] =
          socket === 'AM5' || socket === 'LGA1851'
            ? ['DDR5']
            : socket === 'LGA1700'
              ? ['DDR4', 'DDR5']
              : ['DDR4'];

        const tdpWatts = /9950|9900|12900|285K/i.test(descUpper)
          ? 170
          : /12700|7700X|9700X/i.test(descUpper)
            ? 125
            : /7600X|9600X/i.test(descUpper)
              ? 105
              : 65;

        const includesCooler = !/BLISTER|KF|285K|7600X|7700X|9600X|9700X|9900X|9950/i.test(
          `${catHeader} ${descUpper}`,
        );
        const graphicsCapability = getGraphicsCapability(desc);

        results.push({
          id,
          sku,
          name: desc,
          brand,
          priceUsd,
          stock,
          ...(it.imageUrl ? { imageUrl: it.imageUrl } : {}),
          specs: {
            category: 'CPU',
            socket,
            tdpWatts,
            supportedRam,
            includesCooler,
            ...(graphicsCapability !== 'unverified'
              ? { hasIntegratedGraphics: graphicsCapability === 'integrated' }
              : {}),
          },
        });
      } else if (category === 'MOTHERBOARD') {
        const socket = /AM5|B840|B650|A620|X870/i.test(descUpper)
          ? 'AM5'
          : /AM4|AMD4|B550|A520|B450/i.test(descUpper)
            ? 'AM4'
            : /1851|Z890|B860|H810/i.test(descUpper)
              ? 'LGA1851'
              : 'LGA1700';

        const formFactor = /MINI-ITX|ITX/i.test(descUpper)
          ? 'Mini-ITX'
          : /MATX|M-ATX|[BHAZX]\d{3}M/i.test(descUpper)
            ? 'Micro-ATX'
            : 'ATX';

        const ramStandard = /DDR5|AM5|1851|B840|B650|X870|Z890|B860|H810|A620/i.test(descUpper)
          ? 'DDR5'
          : 'DDR4';

        const ramSlots = /H610|A520|A620|H810|B840M-B/i.test(descUpper) ? 2 : 4;

        results.push({
          id,
          sku,
          name: desc,
          brand,
          priceUsd,
          stock,
          ...(it.imageUrl ? { imageUrl: it.imageUrl } : {}),
          specs: {
            category: 'MOTHERBOARD',
            socket,
            formFactor,
            ramStandard,
            ramSlots,
            maxRamGb: ramSlots === 2 ? 64 : 128,
            m2Slots: formFactor === 'ATX' ? 3 : 2,
            sataPorts: 4,
            tdpWatts: 30,
          },
        });
      } else if (category === 'RAM') {
        const standard: 'DDR4' | 'DDR5' = /DDR5|5200|5600|6000|6400/i.test(descUpper)
          ? 'DDR5'
          : 'DDR4';
        const modulesCount = /16X2|2X16|2X8|8X2|2X32|32X2/i.test(descUpper) ? 2 : 1;
        const capMatch = descUpper.match(/(\d+)\s*GB/i);
        const totalCap = capMatch ? Number(capMatch[1]) : 16;
        const capacityPerModuleGb =
          modulesCount > 1 && totalCap >= modulesCount * 4
            ? Math.round(totalCap / modulesCount)
            : totalCap;
        const speedMatch = descUpper.match(/(\d{4})\s*(?:MHZ|MT\/S)/i);
        const speedMhz = speedMatch ? Number(speedMatch[1]) : standard === 'DDR5' ? 5600 : 3200;

        results.push({
          id,
          sku,
          name: desc,
          brand,
          priceUsd,
          stock,
          ...(it.imageUrl ? { imageUrl: it.imageUrl } : {}),
          specs: {
            category: 'RAM',
            standard,
            modulesCount,
            capacityPerModuleGb,
            speedMhz,
            tdpWatts: 10,
          },
        });
      } else if (category === 'GPU') {
        const vramMatch = descUpper.match(/(\d+)\s*GB/i);
        const vramGb = vramMatch ? Number(vramMatch[1]) : 8;
        const tdpWatts = /5080|4080/i.test(descUpper)
          ? 320
          : /5070\s*TI|4070\s*TI/i.test(descUpper)
            ? 285
            : /5070|4070|9070/i.test(descUpper)
              ? 240
              : /5060|7600|580/i.test(descUpper)
                ? 165
                : /550/i.test(descUpper)
                  ? 55
                  : 180;
        const lengthMm = /TRIPLE\s*FAN|3\s*FAN/i.test(descUpper) ? 315 : 250;
        const recommendedPsuWatts =
          tdpWatts >= 300 ? 850 : tdpWatts >= 230 ? 700 : tdpWatts >= 140 ? 550 : 450;

        results.push({
          id,
          sku,
          name: desc,
          brand,
          priceUsd,
          stock,
          ...(it.imageUrl ? { imageUrl: it.imageUrl } : {}),
          specs: {
            category: 'GPU',
            vramGb,
            tdpWatts,
            lengthMm,
            recommendedPsuWatts,
          },
        });
      } else if (category === 'STORAGE') {
        const interfaceType = /M\.2|NVME|NQ780|NM790/i.test(`${catHeader} ${descUpper}`)
          ? 'NVMe_PCIe_4'
          : 'SATA_3';
        const tbMatch = descUpper.match(/(\d+)\s*TB/i);
        const gbMatch = descUpper.match(/(\d+)\s*GB/i);
        const capacityGb = tbMatch
          ? Number(tbMatch[1]) * 1000
          : gbMatch
            ? Number(gbMatch[1])
            : 512;

        results.push({
          id,
          sku,
          name: desc,
          brand,
          priceUsd,
          stock,
          ...(it.imageUrl ? { imageUrl: it.imageUrl } : {}),
          specs: {
            category: 'STORAGE',
            interfaceType,
            capacityGb,
            tdpWatts: 8,
          },
        });
      } else if (category === 'PSU') {
        const wattMatch = descUpper.match(/(\d{3,4})\s*W\b/i);
        const wattage = wattMatch ? Number(wattMatch[1]) : 650;
        const efficiencyRating = /PLATIN/i.test(descUpper)
          ? '80+ Platinum'
          : /GOLD/i.test(descUpper)
            ? '80+ Gold'
            : /BRONZE/i.test(descUpper)
              ? '80+ Bronze'
              : '80+ White';
        const modular = /MODULAR/i.test(descUpper) && !/NO\s+MODULAR/i.test(descUpper);

        results.push({
          id,
          sku,
          name: desc,
          brand,
          priceUsd,
          stock,
          ...(it.imageUrl ? { imageUrl: it.imageUrl } : {}),
          specs: {
            category: 'PSU',
            wattage,
            efficiencyRating,
            modular,
          },
        });
      } else if (category === 'CASE') {
        const supportedFormFactors: readonly ('E-ATX' | 'ATX' | 'Micro-ATX' | 'Mini-ITX')[] =
          /EATX/i.test(descUpper)
            ? ['E-ATX', 'ATX', 'Micro-ATX', 'Mini-ITX']
            : /MICRO[\s-]*ATX|M-ATX|M100A/i.test(descUpper) &&
                !/\bATX\b/i.test(descUpper.replace(/MICRO[\s-]*ATX|M-ATX/gi, ''))
              ? ['Micro-ATX', 'Mini-ITX']
              : ['ATX', 'Micro-ATX', 'Mini-ITX'];

        results.push({
          id,
          sku,
          name: desc,
          brand,
          priceUsd,
          stock,
          ...(it.imageUrl ? { imageUrl: it.imageUrl } : {}),
          specs: {
            category: 'CASE',
            supportedFormFactors,
            maxGpuLengthMm: 360,
            maxCoolerHeightMm: 165,
          },
        });
      } else if (category === 'COOLER') {
        const isLiquidAio = isLiquidCoolerDescription(descUpper);
        results.push({
          id,
          sku,
          name: desc,
          brand,
          priceUsd,
          stock,
          ...(it.imageUrl ? { imageUrl: it.imageUrl } : {}),
          specs: {
            category: 'COOLER',
            supportedSockets: ['AM4', 'AM5', 'LGA1200', 'LGA1700', 'LGA1851'],
            heightMm: isLiquidAio ? 52 : 155,
            maxTdpCapacityWatts: isLiquidAio ? 280 : 200,
            isLiquidAio,
            tdpWatts: isLiquidAio ? 15 : 5,
          },
        });
      }
    }

    return results;
  }

  private generateFallbackSku(brand: string, name: string): string {
    const cleanNameTokens = name
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const cleanBrand = brand
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (cleanNameTokens.startsWith(cleanBrand)) {
      return cleanNameTokens.slice(0, 48);
    }
    return `${cleanBrand}-${cleanNameTokens}`.slice(0, 48);
  }
}

export class GeminiBuildEvaluatorAdapter implements AiBuildEvaluatorPort {
  public constructor(
    private readonly apiKey: string,
    private readonly models: readonly string[] = DEFAULT_GEMINI_MODELS,
  ) {}

  public async evaluateCompleteBuild(params: {
    readonly build: PCBuild;
    readonly validation: BuildValidationReport;
    readonly availableCatalog: readonly HardwareComponent[];
    readonly targetBudgetUsd?: number | null;
  }): Promise<BuildAiEvaluation> {
    const rawBudget = params.targetBudgetUsd ?? params.build.targetBudgetUsd;
    const effectiveBudget =
      typeof rawBudget === 'number' && rawBudget > 0 ? rawBudget : null;

    if (this.apiKey && this.apiKey.trim().length > 0) {
      try {
        const { targetBudgetUsd: _omitBudget, ...buildForPrompt } = params.build;
        const rawText = await callGeminiWithFallback({
          apiKey: this.apiKey,
          systemPrompt: BUILD_EVALUATOR_SYSTEM_PROMPT,
          userJson: JSON.stringify({
            build: buildForPrompt,
            validation: params.validation,
            ...(effectiveBudget !== null
              ? { clientBudgetReferenceUsd: effectiveBudget }
              : {}),
            availableCatalog: params.availableCatalog.map((c) => ({
              id: c.id,
              name: c.name,
              brand: c.brand,
              priceUsd: c.priceUsd,
              specs: c.specs,
            })),
          }),
          temperature: 0.2,
          models: this.models,
        });

        return JSON.parse(stripJsonCodeFences(rawText)) as BuildAiEvaluation;
      } catch {
        // Fallback to deterministic hardware architect evaluation when all LLM endpoints fail
      }
    }

    return this.buildDeterministicEvaluation({
      ...params,
      targetBudgetUsd: effectiveBudget,
    });
  }

  public async generateMarketingTitles(
    builds: readonly BuildMarketingInputItem[],
    userAnswers?: WizardUserAnswersInput,
  ): Promise<readonly BuildMarketingCopyItem[]> {
    if (builds.length === 0) {
      return [];
    }

    if (this.apiKey && this.apiKey.trim().length > 0) {
      try {
        const rawText = await callGeminiWithFallback({
          apiKey: this.apiKey,
          systemPrompt: WIZARD_MARKETING_BATCH_SYSTEM_PROMPT,
          userJson: JSON.stringify({
            ...(userAnswers ? { userAnswers } : {}),
            builds,
          }),
          temperature: 0.4,
          models: this.models,
        });

        const parsed = JSON.parse(stripJsonCodeFences(rawText)) as BuildMarketingCopyItem[];
        if (Array.isArray(parsed) && parsed.length === builds.length) {
          return parsed;
        }
      } catch {
        // Fallback to deterministic marketing copy
      }
    }

    return builds.map((b, idx) => {
      const tier = b.tier ?? (b.priceUsd >= 1400 ? 'formula1' : b.priceUsd >= 750 ? 'balanced' : 'budget');
      const variantSuffix = idx > 0 ? ` Ed. ${idx + 1}` : '';

      if (tier === 'budget') {
        return {
          id: b.id,
          badge_superior: 'USO DIARIO RÁPIDO',
          titulo_principal: idx === 0 ? 'Línea Esencial — Fluidez Total' : `Línea Esencial — Ágil${variantSuffix}`,
          subtitulo_gancho: 'Respuesta inmediata y arranque veloz cuidando cada dólar de tu presupuesto.',
          rendimiento_objetivo: 'Fluidez en Trabajo y Juegos Livianos',
          explicacion_ia: `Equilibrio inteligente por $${b.priceUsd} USD para trabajar, estudiar y jugar sin gastar de más.`,
        };
      }

      if (tier === 'balanced') {
        return {
          id: b.id,
          badge_superior: 'ALTO RENDIMIENTO',
          titulo_principal: idx === 1 || idx === 0 ? 'Serie Pro — Alto Rendimiento' : `Serie Pro — Equilibrio${variantSuffix}`,
          subtitulo_gancho: 'Potencia sostenida para disfrutar tus proyectos y juegos favoritos con fluidez superior.',
          rendimiento_objetivo: 'Gráficos Altos y Multitarea Fluida',
          explicacion_ia: `Combinación balanceada de procesador y gráficos por $${b.priceUsd} USD sin cuellos de botella.`,
        };
      }

      return {
        id: b.id,
        badge_superior: 'POTENCIA EXTREMA',
        titulo_principal: idx === 2 || idx === 0 ? 'Serie Titan — Máximo Poder' : `Serie Titan — Élite${variantSuffix}`,
        subtitulo_gancho: 'Capacidad de sobra para las tareas y títulos más exigentes del mercado actual.',
        rendimiento_objetivo: 'Máxima Calidad y Velocidad Sin Límites',
        explicacion_ia: `Arquitectura tope de gama por $${b.priceUsd} USD preparada para cargas intensivas y años de vigencia.`,
      };
    });
  }

  private buildDeterministicEvaluation(params: {
    readonly build: PCBuild;
    readonly validation: BuildValidationReport;
    readonly availableCatalog: readonly HardwareComponent[];
    readonly targetBudgetUsd?: number | null;
  }): BuildAiEvaluation {
    const { build, validation, availableCatalog } = params;
    const budgetCap =
      typeof params.targetBudgetUsd === 'number' && params.targetBudgetUsd > 0
        ? params.targetBudgetUsd
        : null;
    const withinBudgetCap = (currentPartPrice: number, candidatePrice: number): boolean => {
      if (budgetCap === null) return true;
      return validation.totalPriceUsd - currentPartPrice + candidatePrice <= budgetCap * 1.1;
    };
    const recommendations: CatalogSwapRecommendation[] = [];

    let score = validation.isCompatible ? 8.8 : 3.5;

    if (
      build.cpu &&
      build.motherboard &&
      build.cpu.specs.socket !== build.motherboard.specs.socket
    ) {
      const compatibleMobo = availableCatalog.find(
        (c): c is HardwareComponent<MotherboardSpecs> =>
          c.specs.category === 'MOTHERBOARD' && c.specs.socket === build.cpu?.specs.socket,
      );
      if (compatibleMobo) {
        recommendations.push({
          category: 'MOTHERBOARD',
          recommendedComponentId: compatibleMobo.id,
          recommendedComponentName: compatibleMobo.name,
          priceUsd: compatibleMobo.priceUsd,
          reason: `Reemplaza tu placa madre actual para coincidir con el socket ${build.cpu.specs.socket} del ${build.cpu.name}.`,
        });
      }
    }

    const x3dCpu = availableCatalog.find(
      (c) =>
        c.specs.category === 'CPU' &&
        c.name.toLowerCase().includes('x3d') &&
        c.id !== build.cpu?.id &&
        (!build.motherboard || c.specs.socket === build.motherboard.specs.socket),
    );
    if (x3dCpu && withinBudgetCap(build.cpu?.priceUsd ?? 0, x3dCpu.priceUsd)) {
      recommendations.push({
        category: 'CPU',
        recommendedComponentId: x3dCpu.id,
        recommendedComponentName: x3dCpu.name,
        priceUsd: x3dCpu.priceUsd,
        reason:
          '3D V-Cache dentro del catálogo disponible: dispara los FPS mínimos (1% lows) en juegos competitivos y simuladores.',
      });
    } else if (validation.isCompatible && build.cpu?.name.toLowerCase().includes('x3d')) {
      score += 0.7;
    } else if (
      validation.isCompatible &&
      budgetCap !== null &&
      recommendations.length === 0
    ) {
      score += 0.6;
    }

    const vramGb = build.gpu?.specs.vramGb ?? 0;
    if (validation.isCompatible && vramGb >= 16) {
      score += 0.3;
    }

    const finalScore = Math.max(1, Math.min(10, Number(score.toFixed(1))));

    const gamingAndWorkloads: string[] = [];
    if (vramGb >= 16) {
      gamingAndWorkloads.push(
        `Gaming 1440p Ultra y 4K nativo/DLSS con Ray Tracing activado gracias a los ${vramGb}GB de VRAM de la ${build.gpu?.name}.`,
      );
      gamingAndWorkloads.push(
        'Streaming NVENC/AV1 en simultáneo, renderizado 3D (Blender/Unreal) y edición de video 4K sin saturar el buffer de memoria.',
      );
    } else if (vramGb >= 8) {
      gamingAndWorkloads.push(
        'Gaming fluido en 1080p Ultra y 1440p Alto en eSports y AAA actuales.',
      );
    } else {
      gamingAndWorkloads.push(
        'Uso de oficina avanzada, programación, multitarea y títulos eSports ligeros con gráficos integrados.',
      );
    }

    const totalRamGb =
      build.ram?.reduce(
        (acc, r) => acc + r.specs.modulesCount * r.specs.capacityPerModuleGb,
        0,
      ) ?? 0;
    if (totalRamGb >= 32) {
      gamingAndWorkloads.push(
        `Multitarea pesada blindada con ${totalRamGb}GB de RAM en Dual-Channel de baja latencia.`,
      );
    }

    const bottleneckAnalysis = !validation.isCompatible
      ? `Atención prioritaria: existen ${validation.issues.length} conflicto(s) en el armado (${validation.issues.map((i) => i.message).join(' ')}). Corregilos antes de comprar.`
      : build.cpu && build.gpu
        ? `Balance térmico y de cómputo excelente entre ${build.cpu.name} (${build.cpu.specs.tdpWatts}W) y ${build.gpu.name} (${build.gpu.specs.tdpWatts}W). Cuello de botella inferior al 4% en resoluciones 1440p/4K.`
        : 'Los componentes seleccionados trabajan holgados sin estrangulamiento térmico ni eléctrico.';

    const socketName = build.motherboard?.specs.socket ?? build.cpu?.specs.socket ?? 'actual';
    const headroom = validation.power.headroomPercentage;
    const upgradeEase =
      socketName === 'AM5'
        ? `Facilidad de actualización SOBRESALIENTE: la plataforma AM5 tiene soporte de nuevas generaciones de procesadores sin cambiar placa madre, y tu fuente deja ${headroom ?? 30}% de margen libre (${validation.power.baseTdpWatts}W de consumo base sobre ${validation.power.currentPsuWatts ?? validation.power.recommendedPsuWatts}W).`
        : `Facilidad de actualización MEDIA-ALTA: tenés ranuras M.2 y DIMM listas para expandir almacenamiento y RAM, con un consumo base controlado de ${validation.power.baseTdpWatts}W.`;

    const verdictSummary = validation.isCompatible
      ? `Un ensamble sumamente sólido y equilibrado (${validation.totalPriceUsd} USD). Los componentes conversan en la misma frecuencia sin cuellos de botella severos y con un margen energético seguro.`
      : 'El ensamble tiene potencial pero presenta incompatibilidades físicas que impiden su funcionamiento directo. Revisá las sugerencias de nuestro catálogo para dejarlo 100% operativo.';

    const parael10: BuildAiParaEl10 =
      finalScore >= 10
        ? {
            necesario: false,
            recomendacion:
              '¡Tu equipo ya alcanzó el 10/10! Está completamente balanceado y no necesita más cambios.',
          }
        : recommendations[0]
          ? {
              necesario: true,
              recomendacion: `Para llevar el equipo a 10/10, priorizá cambiar ${recommendations[0].category} por ${recommendations[0].recommendedComponentName}: ${recommendations[0].reason}`,
            }
          : !validation.isCompatible
            ? {
                necesario: true,
                recomendacion:
                  'Corregí primero las incompatibilidades físicas y eléctricas detectadas para encaminar el equipo al 10/10.',
              }
            : {
                necesario: true,
                recomendacion:
                  vramGb < 16
                    ? 'Subir a una GPU con 16GB+ de VRAM junto a un procesador con 3D V-Cache llevaría este ensamble al 10/10.'
                    : 'Sumar un procesador X3D o mayor margen eléctrico en fuente 80+ Gold cerraría la brecha hasta el 10/10.',
              };

    return {
      scoreOutOf10: finalScore,
      tierLabel: !validation.isCompatible
        ? 'Requiere Ajuste de Compatibilidad'
        : vramGb >= 16
          ? 'High-End 1440p / 4K'
          : 'Sweetspot Balanced Rig',
      verdictSummary,
      gamingAndWorkloads,
      bottleneckAnalysis,
      upgradeEase,
      parael10,
      catalogRecommendations: recommendations,
    };
  }
}
