import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CreateAdminComponentSchema,
  UpdateAdminComponentSchema,
  normalizeAdminComponentSpecs,
} from './admin-component.schema.ts';

test('CreateAdminComponentSchema validates a CPU and generates normalized specs', () => {
  const parsed = CreateAdminComponentSchema.parse({
    name: 'AMD Ryzen 5 7600',
    brand: 'AMD',
    priceUsd: 215,
    stock: 8,
    specs: {
      category: 'CPU',
      socket: 'AM5',
      tdpWatts: 65,
      supportedRam: ['DDR5'],
      includesCooler: true,
      hasIntegratedGraphics: true,
    },
  });

  assert.equal(parsed.name, 'AMD Ryzen 5 7600');
  assert.equal(parsed.specs.category, 'CPU');
  const normalized = normalizeAdminComponentSpecs('CPU', parsed.specs);
  assert.equal(normalized.category, 'CPU');
});

test('CreateAdminComponentSchema rejects negative price or empty name', () => {
  assert.throws(() =>
    CreateAdminComponentSchema.parse({
      name: '',
      brand: 'AMD',
      priceUsd: -10,
      stock: 1,
      specs: { category: 'CPU' },
    }),
  );
});

test('UpdateAdminComponentSchema accepts partial updates like price and stock only', () => {
  const parsed = UpdateAdminComponentSchema.parse({
    priceUsd: 199.5,
    stock: 0,
  });

  assert.equal(parsed.priceUsd, 199.5);
  assert.equal(parsed.stock, 0);
  assert.equal(parsed.specs, undefined);
});

test('CreateAdminComponentSchema enforces image limits for components (1-2) and peripherals (1-8)', () => {
  assert.throws(() =>
    CreateAdminComponentSchema.parse({
      name: 'CPU sin fotos',
      brand: 'AMD',
      priceUsd: 150,
      stock: 2,
      images: [],
      specs: { category: 'CPU' },
    }),
  );

  assert.throws(() =>
    CreateAdminComponentSchema.parse({
      name: 'CPU con 3 fotos',
      brand: 'AMD',
      priceUsd: 150,
      stock: 2,
      images: ['https://a.com/1.webp', 'https://a.com/2.webp', 'https://a.com/3.webp'],
      specs: { category: 'CPU' },
    }),
  );

  const peripheral = CreateAdminComponentSchema.parse({
    name: 'Teclado Mecánico RGB 65%',
    brand: 'Keychron',
    priceUsd: 89,
    stock: 5,
    images: [
      'https://a.com/1.webp',
      'https://a.com/2.webp',
      'https://a.com/3.webp',
      'https://a.com/4.webp',
    ],
    specs: {
      category: 'PERIPHERAL',
      peripheralCategory: 'KEYBOARD',
      connectivity: 'USB-C / Bluetooth',
      color: 'Negro',
      warrantyMonths: 12,
    },
  });

  assert.equal(peripheral.specs.category, 'PERIPHERAL');
  assert.equal(peripheral.images?.length, 4);
});
