import assert from 'node:assert/strict';
import test from 'node:test';
import {
  articleFormSchema,
  articleToFormValues,
  formValuesToPayload,
} from './articleFormSchema.ts';

test('articleToFormValues leaves price, stock, and technical specs empty for new articles', () => {
  const defaults = articleToFormValues(null);
  assert.equal(defaults.itemKind, 'COMPONENT');
  assert.equal(defaults.priceUsd, '');
  assert.equal(defaults.stock, '');
  assert.equal(defaults.specs.socket, '');
  assert.equal(defaults.specs.tdpWatts, '');
  assert.deepEqual(defaults.specs.supportedRam, []);
});

test('articleFormSchema requires price and required specs, while stock is optional', () => {
  assert.throws(() =>
    articleFormSchema.parse({
      itemKind: 'COMPONENT',
      sku: '',
      name: 'AMD Ryzen 5 7600',
      brand: 'AMD',
      category: 'CPU',
      peripheralCategory: 'MONITOR',
      priceUsd: '',
      stock: '',
      images: ['https://a.com/1.webp'],
      specs: { socket: '', tdpWatts: '', supportedRam: [] },
    }),
  );

  const parsedComponent = articleFormSchema.parse({
    itemKind: 'COMPONENT',
    sku: 'RTX-4060-8G',
    name: 'NVIDIA RTX 4060 8GB',
    brand: 'ASUS',
    category: 'GPU',
    peripheralCategory: 'MONITOR',
    priceUsd: '320',
    stock: '',
    images: ['https://example.com/rtx4060-1.webp', 'https://example.com/rtx4060-2.webp'],
    specs: {
      vramGb: 8,
      tdpWatts: 115,
      lengthMm: 227,
      recommendedPsuWatts: 550,
    },
  });

  const payload = formValuesToPayload(parsedComponent);
  assert.equal(payload.priceUsd, 320);
  assert.equal(payload.stock, 0);
  assert.equal(payload.specs.category, 'GPU');
  assert.equal(payload.specs.vramGb, 8);

  const parsedPeripheral = articleFormSchema.parse({
    itemKind: 'PERIPHERAL',
    sku: 'MON-165',
    name: 'Monitor 27 IPS 165Hz',
    brand: 'LG',
    category: 'PERIPHERAL',
    peripheralCategory: 'MONITOR',
    priceUsd: '240',
    stock: '',
    images: ['https://a.com/1.webp', 'https://a.com/2.webp', 'https://a.com/3.webp'],
    specs: { highlights: 'Panel IPS 165Hz 1ms con soporte ajustable.' },
  });

  const peripheralPayload = formValuesToPayload(parsedPeripheral);
  assert.equal(peripheralPayload.specs.category, 'PERIPHERAL');
  assert.equal(peripheralPayload.specs.peripheralCategory, 'MONITOR');
  assert.equal(peripheralPayload.specs.highlights, 'Panel IPS 165Hz 1ms con soporte ajustable.');
  assert.equal(peripheralPayload.specs.connectivity, undefined);
});
