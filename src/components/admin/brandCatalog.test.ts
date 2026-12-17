import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getBrandLogoUrl,
  mergeBrandOptions,
  normalizeBrandName,
  resolveCanonicalBrand,
} from './brandCatalog.ts';

test('normalizeBrandName trims and collapses extra whitespace', () => {
  assert.equal(normalizeBrandName('  Cooler   Master  '), 'Cooler Master');
  assert.equal(normalizeBrandName('   '), '');
});

test('mergeBrandOptions deduplicates case-insensitively and sorts alphabetically', () => {
  const result = mergeBrandOptions(
    ['asus', 'Koorui', '  MSI '],
    ['koorui', 'Aigo'],
    ['ASUS', 'MSI', 'AMD'],
  );

  assert.deepEqual(result, ['Aigo', 'AMD', 'ASUS', 'Koorui', 'MSI']);
});

test('resolveCanonicalBrand returns existing casing when matched and cleaned name when new', () => {
  const options = ['AMD', 'ASUS', 'Logitech'];
  assert.equal(resolveCanonicalBrand('logitech', options), 'Logitech');
  assert.equal(resolveCanonicalBrand('  Koorui  ', options), 'Koorui');
  assert.equal(resolveCanonicalBrand('   ', options), '');
});

test('getBrandLogoUrl returns Simple Icons SVG URL for known brands and null for unknown ones', () => {
  assert.equal(getBrandLogoUrl('ASUS'), 'https://cdn.simpleicons.org/asus/e6ece5');
  assert.equal(getBrandLogoUrl('  logitech '), 'https://cdn.simpleicons.org/logitech/e6ece5');
  assert.equal(getBrandLogoUrl('Marca Inventada XYZ'), null);
});
