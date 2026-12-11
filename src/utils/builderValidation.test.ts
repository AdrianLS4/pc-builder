import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BuildConfiguration,
  ComponentCategory,
  ComponentItem,
} from '../types/pcBuilder';
import {
  REQUIRED_BUILDER_CATEGORIES,
  getMissingRequiredCategories,
  isBuildReadyForReview,
  isCategoryRequired,
} from './builderValidation';

const makeItem = (category: ComponentCategory): ComponentItem => ({
  id: `test-${category}`,
  name: `Test ${category}`,
  brand: 'TestBrand',
  category,
  priceUSD: 100,
  description: 'Test component',
  imageIcon: '',
  specs: {},
});

const emptyBuild = (): BuildConfiguration => ({
  cpu: null,
  cooler: null,
  motherboard: null,
  ram: null,
  storage: null,
  gpu: null,
  case: null,
  psu: null,
});

test('only gpu is optional; all other 7 categories are required', () => {
  assert.equal(isCategoryRequired('gpu'), false);
  for (const category of REQUIRED_BUILDER_CATEGORIES) {
    assert.equal(isCategoryRequired(category), true);
  }
  assert.equal(REQUIRED_BUILDER_CATEGORIES.length, 7);
});

test('empty build and gpu-only build are not ready for review', () => {
  const empty = emptyBuild();
  assert.equal(isBuildReadyForReview(empty), false);
  assert.equal(getMissingRequiredCategories(empty).length, 7);

  const gpuOnly: BuildConfiguration = { ...empty, gpu: makeItem('gpu') };
  assert.equal(isBuildReadyForReview(gpuOnly), false);
  assert.equal(getMissingRequiredCategories(gpuOnly).length, 7);
});

test('build with all 7 required parts and no GPU is ready for review', () => {
  const withoutGpu: BuildConfiguration = {
    cpu: makeItem('cpu'),
    cooler: makeItem('cooler'),
    motherboard: makeItem('motherboard'),
    ram: makeItem('ram'),
    storage: makeItem('storage'),
    gpu: null,
    case: makeItem('case'),
    psu: makeItem('psu'),
  };

  assert.equal(isBuildReadyForReview(withoutGpu), true);
  assert.deepEqual(getMissingRequiredCategories(withoutGpu), []);
});

test('build missing any single required category is not ready even with GPU selected', () => {
  const missingPsu: BuildConfiguration = {
    cpu: makeItem('cpu'),
    cooler: makeItem('cooler'),
    motherboard: makeItem('motherboard'),
    ram: makeItem('ram'),
    storage: makeItem('storage'),
    gpu: makeItem('gpu'),
    case: makeItem('case'),
    psu: null,
  };

  assert.equal(isBuildReadyForReview(missingPsu), false);
  assert.deepEqual(getMissingRequiredCategories(missingPsu), ['psu']);
});

test('build with all 8 components including GPU is ready for review', () => {
  const fullBuild: BuildConfiguration = {
    cpu: makeItem('cpu'),
    cooler: makeItem('cooler'),
    motherboard: makeItem('motherboard'),
    ram: makeItem('ram'),
    storage: makeItem('storage'),
    gpu: makeItem('gpu'),
    case: makeItem('case'),
    psu: makeItem('psu'),
  };

  assert.equal(isBuildReadyForReview(fullBuild), true);
  assert.deepEqual(getMissingRequiredCategories(fullBuild), []);
});
