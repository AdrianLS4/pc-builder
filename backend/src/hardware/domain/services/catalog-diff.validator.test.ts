import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { CpuSpecs, HardwareComponent } from '../entities.ts';
import { CatalogDiffValidator } from './catalog-diff.validator.ts';

function makeCpu(overrides: Partial<HardwareComponent<CpuSpecs>> = {}): HardwareComponent<CpuSpecs> {
  return {
    id: overrides.id ?? '11111111-1111-4111-8111-111111111111',
    sku: overrides.sku ?? 'AMD-7600X',
    name: overrides.name ?? 'AMD Ryzen 5 7600X',
    brand: overrides.brand ?? 'AMD',
    priceUsd: overrides.priceUsd ?? 185,
    stock: overrides.stock ?? 10,
    ...(overrides.imageUrl ? { imageUrl: overrides.imageUrl } : {}),
    specs: overrides.specs ?? {
      category: 'CPU',
      socket: 'AM5',
      tdpWatts: 105,
      supportedRam: ['DDR5'],
      includesCooler: false,
      hasIntegratedGraphics: true,
    },
  };
}

describe('CatalogDiffValidator', () => {
  it('classifies NEW, MODIFIED, and UNCHANGED items and skips in-file duplicates', () => {
    const existing = [
      makeCpu({ id: 'uuid-existing-1', sku: 'AMD-7600X', name: 'AMD Ryzen 5 7600X', priceUsd: 185 }),
      makeCpu({ id: 'uuid-existing-2', sku: 'AMD-9600X', name: 'AMD Ryzen 5 9600X', priceUsd: 225 }),
    ];

    const incoming = [
      makeCpu({ id: 'temp-1', sku: 'AMD-7600X', name: 'AMD Ryzen 5 7600X', priceUsd: 185 }), // UNCHANGED
      makeCpu({ id: 'temp-2', sku: 'AMD-9600X', name: 'AMD Ryzen 5 9600X', priceUsd: 215 }), // MODIFIED price
      makeCpu({ id: 'temp-dup', sku: 'AMD-9600X', name: 'AMD Ryzen 5 9600X', priceUsd: 215 }), // DUPLICATE
      makeCpu({ id: 'temp-3', sku: 'AMD-9700X', name: 'AMD Ryzen 7 9700X', priceUsd: 315 }), // NEW
    ];

    const report = CatalogDiffValidator.validate(incoming, existing);

    assert.equal(report.summary.totalAnalyzed, 3);
    assert.equal(report.summary.unchangedCount, 1);
    assert.equal(report.summary.modifiedCount, 1);
    assert.equal(report.summary.newCount, 1);
    assert.equal(report.summary.inFileDuplicatesSkipped, 1);

    const modified = report.items.find((i) => i.status === 'MODIFIED');
    assert.ok(modified);
    assert.equal(modified.component.id, 'uuid-existing-2');
    assert.deepEqual(modified.diff?.priceUsd, { old: 225, new: 215 });
  });
});
