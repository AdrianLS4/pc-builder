import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ExtractedCatalogItem } from '../../domain/ports.ts';
import { GeminiHardwareExtractorAdapter } from './llm.adapter.ts';

describe('GeminiHardwareExtractorAdapter', () => {
  it('cleans json codeblocks and normalizes component specs with UUIDs and SKUs', async () => {
    const rawMockResponse = `\`\`\`json
[
  {
    "sku": "BX8071512700KF",
    "name": "Intel Core i7-12700KF",
    "brand": "Intel",
    "priceUsd": 313.0,
    "stock": 10,
    "specs": {
      "category": "CPU",
      "socket": "LGA1700",
      "tdpWatts": 125,
      "supportedRam": ["DDR4", "DDR5"],
      "includesCooler": false,
      "hasIntegratedGraphics": false
    }
  },
  {
    "sku": "PRO-B840M-B",
    "name": "MSI PRO B840M-B",
    "brand": "MSI",
    "priceUsd": 92.0,
    "stock": 10,
    "specs": {
      "category": "MOTHERBOARD",
      "socket": "AM5",
      "formFactor": "Micro-ATX",
      "ramStandard": "DDR5",
      "ramSlots": 2,
      "maxRamGb": 128,
      "m2Slots": 2,
      "sataPorts": 4,
      "tdpWatts": 25
    }
  }
]
\`\`\``;

    const adapter = new GeminiHardwareExtractorAdapter('test-key');
    const parsed = adapter.parseAndValidateResponse(rawMockResponse);

    assert.equal(parsed.length, 2);

    const cpu = parsed[0];
    assert.ok(cpu);
    assert.equal(cpu.sku, 'BX8071512700KF');
    assert.equal(cpu.name, 'Intel Core i7-12700KF');
    assert.equal(cpu.specs.category, 'CPU');
    assert.equal(cpu.specs.socket, 'LGA1700');
    assert.equal(cpu.specs.includesCooler, false);
    assert.ok(cpu.id && cpu.id.length > 10, 'Should assign a valid ID if omitted');

    const mobo = parsed[1];
    assert.ok(mobo);
    assert.equal(mobo.specs.category, 'MOTHERBOARD');
    assert.equal(mobo.specs.socket, 'AM5');
    assert.equal(mobo.specs.formFactor, 'Micro-ATX');
    assert.equal(mobo.specs.ramStandard, 'DDR5');
  });

  it('generates fallback SKU when SKU is empty or missing', async () => {
    const rawMockResponse = JSON.stringify([
      {
        name: 'MSI MAG B650 Tomahawk WiFi',
        brand: 'MSI',
        priceUsd: 199.99,
        specs: {
          category: 'MOTHERBOARD',
          socket: 'AM5',
          formFactor: 'ATX',
          ramStandard: 'DDR5',
          ramSlots: 4,
          maxRamGb: 192,
          m2Slots: 3,
          sataPorts: 6,
          tdpWatts: 30,
        },
      },
    ]);

    const adapter = new GeminiHardwareExtractorAdapter('test-key');
    const parsed = adapter.parseAndValidateResponse(rawMockResponse);

    assert.equal(parsed.length, 1);
    assert.ok(parsed[0]?.sku, 'Should have generated a fallback SKU');
    assert.ok(parsed[0]?.sku.includes('MSI-MAG-B650'), 'Fallback SKU should be derived from name');
  });

  it('filters out invalid or non-builder items that lack valid specs', async () => {
    const rawMockResponse = JSON.stringify([
      {
        name: 'Lenovo IdeaPad Slim 3 Laptop',
        brand: 'Lenovo',
        priceUsd: 845.0,
        specs: null,
      },
      {
        name: 'Kingston Fury Beast 16GB DDR4 3200',
        brand: 'Kingston',
        priceUsd: 38.5,
        specs: {
          category: 'RAM',
          standard: 'DDR4',
          modulesCount: 1,
          capacityPerModuleGb: 16,
          speedMhz: 3200,
          tdpWatts: 10,
        },
      },
    ]);

    const adapter = new GeminiHardwareExtractorAdapter('test-key');
    const parsed = adapter.parseAndValidateResponse(rawMockResponse);

    assert.equal(parsed.length, 1);
    assert.equal(parsed[0]?.name, 'Kingston Fury Beast 16GB DDR4 3200');
    assert.equal(parsed[0]?.specs.category, 'RAM');
  });

  it('classifies CASE items as CASE even when description mentions SUPPORT MOTHERBOARD, PSU, SSD, or FANS', () => {
    const items: ExtractedCatalogItem[] = [
      {
        rowNumber: 150,
        categoryHeader: 'CASE',
        description:
          'CASE-BK ESGAMING ENKIDOBLACK SUPPORT ATX, MICROATX, SUPPORT PSU, SSD*2, LOCKED 6 ARGB FANS',
        brand: 'ESGAMING',
        priceUsd: 90,
        imageUrl: null,
        rawData: {},
      },
      {
        rowNumber: 151,
        categoryHeader: 'REFRIGERACION LIQUIDA Y FAN COOLER',
        description: 'VENTILADOR DEEPCOOL RF 120 FS PARA CASE',
        brand: 'DEEPCOOL',
        priceUsd: 5,
        imageUrl: null,
        rawData: {},
      },
    ];

    const adapter = new GeminiHardwareExtractorAdapter('');
    const extracted = adapter.extractDeterministically(items);

    assert.equal(extracted.length, 1);
    assert.equal(extracted[0]?.specs.category, 'CASE');
  });

  it('never assigns AMD socket AM5/AM4 to Intel Core CPUs like i7-7700 or i5-7600', () => {
    const items: ExtractedCatalogItem[] = [
      {
        rowNumber: 12,
        categoryHeader: 'PROCESADOR',
        description: 'PROCESADOR INTEL® CORE™ I7-7700 CACHÉ DE 8M, HASTA 4,20 GHZ BLISTER',
        brand: 'INTEL',
        priceUsd: 95,
        imageUrl: null,
        rawData: { SKU: 'BX80677I77700' },
      },
      {
        rowNumber: 13,
        categoryHeader: 'PROCESADOR',
        description: 'PROCESADOR AMD RYZEN 7 7700X AM5',
        brand: 'AMD',
        priceUsd: 299,
        imageUrl: null,
        rawData: {},
      },
    ];

    const adapter = new GeminiHardwareExtractorAdapter('');
    const extracted = adapter.extractDeterministically(items);

    assert.equal(extracted.length, 2);
    assert.equal(extracted[0]?.specs.category, 'CPU');
    if (extracted[0]?.specs.category === 'CPU') {
      assert.equal(extracted[0].specs.socket, 'LGA1151');
      assert.deepEqual(extracted[0].specs.supportedRam, ['DDR4']);
    }
    assert.equal(extracted[1]?.specs.category, 'CPU');
    if (extracted[1]?.specs.category === 'CPU') {
      assert.equal(extracted[1].specs.socket, 'AM5');
      assert.deepEqual(extracted[1].specs.supportedRam, ['DDR5']);
    }
  });
});
