import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCompatibility,
  combineCompatibilityReports,
  checkComponentCompatibility,
  calculateEstimatedWattage,
  filterCompatibleComponents,
  diagnoseZeroCompatibleOptions,
  filterViableCatalog,
  filterViableComponentsForStep,
} from './compatibilityEngine';
import { BuildConfiguration, ComponentItem } from '../types/pcBuilder';
import { COMPONENTS_CATALOG } from '../data/componentsData';
import { getMissingRequiredCategories } from './builderValidation';

test('Intel KF without dedicated graphics warns and requires a GPU before review', () => {
  const cpu = { ...findPart('cpu-intel-i7-14700k'), name: 'Intel Core i9-12900KF', specs: {
    ...findPart('cpu-intel-i7-14700k').specs, hasIntegratedGraphics: false,
  } };
  const build: BuildConfiguration = {
    cpu, motherboard: null, gpu: null, ram: null, storage: null,
    cooler: null, psu: null, case: null,
  };
  assert.ok(getMissingRequiredCategories(build).includes('gpu'));
  assert.ok(evaluateCompatibility(build).issues.some((issue) => issue.id === 'dedicated-gpu-required'));
  assert.equal(checkComponentCompatibility(cpu, { ...build, cpu: null }).isCompatible, true);
  const gpu = findPart('gpu-rtx-4080-super');
  assert.ok(!getMissingRequiredCategories({ ...build, gpu }).includes('gpu'));
  assert.ok(!evaluateCompatibility({ ...build, gpu }).issues.some((issue) => issue.id === 'dedicated-gpu-required'));
});

test('unverified CPU with optimistic backend flag still requires a GPU', () => {
  const cpu = {
    ...findPart('cpu-intel-i7-14700k'),
    name: 'New Ryzen Model 11950',
    specs: { hasIntegratedGraphics: true },
  };
  const build: BuildConfiguration = {
    cpu, motherboard: null, gpu: null, ram: null, storage: null,
    cooler: null, psu: null, case: null,
  };
  assert.ok(getMissingRequiredCategories(build).includes('gpu'));
  assert.match(evaluateCompatibility(build).issues.find((issue) => issue.id === 'dedicated-gpu-required')?.message ?? '', /No está confirmado/);
  assert.ok(!getMissingRequiredCategories({ ...build, cpu: findPart('cpu-amd-ryzen-5-7600') }).includes('gpu'));
});

test('Ryzen 5 9600X keeps integrated graphics status when backend validation arrives', () => {
  const cpu = { ...findPart('cpu-amd-ryzen-5-7600'), name: 'PROCESADOR AMD RYZEN™ 5 9600X AM5' };
  const build: BuildConfiguration = {
    cpu, motherboard: null, gpu: null, ram: null, storage: null,
    cooler: null, psu: null, case: null,
  };
  const local = evaluateCompatibility(build);
  assert.ok(!getMissingRequiredCategories(build).includes('gpu'));
  assert.ok(!local.issues.some((issue) => issue.id === 'dedicated-gpu-required'));
  const staleRemote = {
    ...local, isCompatible: false, hasErrors: true,
    issues: [{
      id: 'MISSING_DEDICATED_GPU-0', severity: 'error' as const,
      title: 'MISSING_DEDICATED_GPU', message: 'Worker antiguo',
      affectedComponents: ['cpu', 'gpu'] as const,
    }],
  };
  const merged = combineCompatibilityReports(local, {
    ...staleRemote,
    issues: staleRemote.issues.map((issue) => ({ ...issue, affectedComponents: [...issue.affectedComponents] })),
  });
  assert.equal(merged.isCompatible, true);
  assert.equal(merged.issues.length, 0);
});

test('local GPU warning survives an older backend saying compatible', () => {
  const cpu = { ...findPart('cpu-amd-ryzen-5-7600'), name: 'Ryzen Unknown 11950', specs: { hasIntegratedGraphics: true } };
  const build: BuildConfiguration = {
    cpu, motherboard: null, gpu: null, ram: null, storage: null,
    cooler: null, psu: null, case: null,
  };
  const local = evaluateCompatibility(build);
  const merged = combineCompatibilityReports(local, {
    isCompatible: true, hasErrors: false, hasWarnings: false,
    issues: [], estimatedWattage: 140,
  });
  assert.equal(merged.hasWarnings, true);
  assert.match(merged.issues[0]?.message ?? '', /No está confirmado/);
  assert.ok(getMissingRequiredCategories(build).includes('gpu'));
});

const findPart = (id: string): ComponentItem => {
  const item = COMPONENTS_CATALOG.find((c) => c.id === id);
  if (!item) throw new Error(`Part ${id} not found`);
  return item;
};

test('Compatibility: detects socket mismatch between Arktek H110M (LGA1151) and Ryzen (AM5)', () => {
  const build: BuildConfiguration = {
    case: null,
    motherboard: findPart('mb-arktek-h110m'), // LGA1151
    cpu: findPart('cpu-amd-ryzen-7-7800x3d'), // AM5
    cooler: null,
    ram: null,
    gpu: null,
    storage: null,
    psu: null,
  };

  const report = evaluateCompatibility(build);
  assert.equal(report.isCompatible, false);
  assert.equal(report.hasErrors, true);
  const issue = report.issues.find((i) => i.id === 'socket-mismatch');
  assert.ok(issue, 'Should report socket mismatch');
  assert.match(issue!.message, /socket LGA1151/);
});

test('Compatibility: approves matching Arktek H110M (LGA1151) and Intel i5-6500 (LGA1151)', () => {
  const build: BuildConfiguration = {
    case: null,
    motherboard: findPart('mb-arktek-h110m'), // LGA1151
    cpu: findPart('cpu-intel-i5-6500'), // LGA1151
    cooler: null,
    ram: findPart('ram-corsair-16-ddr4'), // DDR4 matches Arktek H110M DDR4
    gpu: null,
    storage: null,
    psu: findPart('psu-evga-500w'),
  };

  const report = evaluateCompatibility(build);
  assert.equal(report.isCompatible, true);
  assert.equal(report.hasErrors, false);
});

test('Compatibility: detects RAM mismatch (DDR5 RAM on DDR4 motherboard)', () => {
  const build: BuildConfiguration = {
    case: null,
    motherboard: findPart('mb-asus-b760m'), // DDR4
    cpu: findPart('cpu-intel-i5-12400f'),
    cooler: null,
    ram: findPart('ram-gskill-32-ddr5'), // DDR5
    gpu: null,
    storage: null,
    psu: null,
  };

  const report = evaluateCompatibility(build);
  assert.equal(report.isCompatible, false);
  const ramIssue = report.issues.find((i) => i.id === 'ram-type-mismatch');
  assert.ok(ramIssue, 'Should flag DDR4 vs DDR5 mismatch');
});

test('Compatibility: evaluates wattage and flags deficient PSU for high TDP GPU', () => {
  const build: BuildConfiguration = {
    case: null,
    motherboard: null,
    cpu: findPart('cpu-intel-i7-14700k'), // 125W TDP
    cooler: null,
    ram: null,
    gpu: findPart('gpu-rtx-4080-super'), // 320W TDP (estimated total > 500W)
    storage: null,
    psu: findPart('psu-evga-500w'), // 500W PSU is deficient or below recommended 750W
  };

  const { estimatedWattage } = calculateEstimatedWattage(build);
  assert.ok(estimatedWattage >= 500, `Estimated wattage should be >= 500W (actual: ${estimatedWattage})`);

  const report = evaluateCompatibility(build);
  const psuIssue = report.issues.find((i) => i.affectedComponents.includes('psu'));
  assert.ok(psuIssue, 'Should report energy warning or error');
});

test('checkComponentCompatibility: correctly previews candidate component compatibility', () => {
  const currentBuild: BuildConfiguration = {
    case: null,
    motherboard: findPart('mb-gigabyte-b650'), // AM5
    cpu: null,
    cooler: null,
    ram: null,
    gpu: null,
    storage: null,
    psu: null,
  };

  const incompatibleCpu = findPart('cpu-intel-i5-12400f'); // LGA1700
  const checkBad = checkComponentCompatibility(incompatibleCpu, currentBuild);
  assert.equal(checkBad.isCompatible, false);

  const compatibleCpu = findPart('cpu-amd-ryzen-5-7600'); // AM5
  const checkGood = checkComponentCompatibility(compatibleCpu, currentBuild);
  assert.equal(checkGood.isCompatible, true);
});

test('filterCompatibleComponents: excludes incompatible items completely', () => {
  const currentBuild: BuildConfiguration = {
    case: null,
    motherboard: findPart('mb-gigabyte-b650'), // AM5
    cpu: null,
    cooler: null,
    ram: null,
    gpu: null,
    storage: null,
    psu: null,
  };

  const allCpus = COMPONENTS_CATALOG.filter((c) => c.category === 'cpu');
  const compatibleCpus = filterCompatibleComponents(allCpus, currentBuild);

  assert.ok(compatibleCpus.length > 0);
  assert.ok(compatibleCpus.length < allCpus.length);
  assert.ok(compatibleCpus.every((cpu) => cpu.specs.socket === 'AM5'));
});

test('Compatibility: detects CPU supportedRam mismatch and Cooler supportedSockets mismatch', () => {
  const am5Cpu: ComponentItem = {
    ...findPart('cpu-amd-ryzen-5-7600'),
    specs: {
      ...findPart('cpu-amd-ryzen-5-7600').specs,
      supportedRam: ['DDR5'],
    },
  };

  const ddr4Ram = findPart('ram-corsair-16-ddr4');
  const ramCheck = checkComponentCompatibility(ddr4Ram, {
    cpu: am5Cpu,
    motherboard: null,
    gpu: null,
    ram: null,
    storage: null,
    cooler: null,
    psu: null,
    case: null,
  });
  assert.equal(ramCheck.isCompatible, false);

  const lgaOnlyCooler: ComponentItem = {
    id: 'cooler-lga-only',
    name: 'Cooler Intel Only',
    category: 'cooler',
    brand: 'Intel',
    priceUSD: 25,
    imageIcon: 'Fan',
    description: 'LGA1700 only',
    specs: {
      coolerType: 'Air Tower',
      supportedSockets: ['LGA1700'],
    },
  };

  const coolerCheck = checkComponentCompatibility(lgaOnlyCooler, {
    cpu: am5Cpu,
    motherboard: null,
    gpu: null,
    ram: null,
    storage: null,
    cooler: null,
    psu: null,
    case: null,
  });
  assert.equal(coolerCheck.isCompatible, false);
});

test('diagnoseZeroCompatibleOptions: identifies conflicting components and tells user what to change', () => {
  // CPU AM5 + RAM DDR4 leaves 0 compatible motherboards (AM5 boards only use DDR5, DDR4 boards use AM4/LGA)
  const build: BuildConfiguration = {
    cpu: findPart('cpu-amd-ryzen-7-7800x3d'), // AM5
    motherboard: null,
    ram: findPart('ram-corsair-16-ddr4'), // DDR4
    gpu: null,
    storage: null,
    cooler: null,
    psu: null,
    case: null,
  };

  const allMotherboards = COMPONENTS_CATALOG.filter((c) => c.category === 'motherboard');
  const compatibleMbs = filterCompatibleComponents(allMotherboards, build);
  assert.equal(compatibleMbs.length, 0);

  const diagnosis = diagnoseZeroCompatibleOptions('motherboard', allMotherboards, build);
  assert.ok(diagnosis.conflictingCategories.includes('cpu'));
  assert.ok(diagnosis.conflictingCategories.includes('ram'));
  assert.match(diagnosis.shortHint, /Procesador|RAM/i);
  assert.match(diagnosis.explanation, /Procesador/i);
  assert.match(diagnosis.explanation, /Memoria RAM|RAM/i);
});

test('filterViableCatalog: removes direct and multi-hop orphan parts before showing catalog', () => {
  const orphanLga1200Cpu: ComponentItem = {
    id: 'cpu-orphan-lga1200',
    name: 'Intel Core i5-10400F',
    category: 'cpu',
    brand: 'Intel',
    priceUSD: 110,
    imageIcon: 'Cpu',
    description: 'Orphan socket without motherboard in stock',
    specs: { socket: 'LGA1200', tdpWatts: 65 },
  };

  // Remove all DDR4 RAM so LGA1151 CPU + LGA1151 DDR4 Motherboard become a 2-hop dead-end chain
  const catalogWithoutDdr4 = [
    ...COMPONENTS_CATALOG.filter(
      (item) => !(item.category === 'ram' && item.specs.ramType === 'DDR4'),
    ),
    orphanLga1200Cpu,
  ];

  const viable = filterViableCatalog(catalogWithoutDdr4);
  const viableIds = new Set(viable.map((c) => c.id));

  assert.equal(viableIds.has('cpu-orphan-lga1200'), false, 'Direct orphan CPU must be hidden');
  assert.equal(viableIds.has('mb-arktek-h110m'), false, 'DDR4 motherboard without DDR4 RAM in stock must be hidden');
  assert.equal(viableIds.has('cpu-intel-i5-6500'), false, 'LGA1151 CPU whose only motherboard needs out-of-stock DDR4 must be hidden');
  assert.equal(viableIds.has('cpu-amd-ryzen-5-7600'), true, 'AM5 + DDR5 ecosystem remains viable');
  assert.equal(viableIds.has('mb-gigabyte-b650'), true, 'AM5 motherboard remains viable');
});

test('filterViableCatalog: tolerates an entirely out-of-stock category without emptying the builder', () => {
  const catalogWithoutStorage = COMPONENTS_CATALOG.filter((item) => item.category !== 'storage');
  const viable = filterViableCatalog(catalogWithoutStorage);

  assert.ok(viable.length > 0, 'Viable catalog must not be empty when one category has 0 stock');
  assert.ok(viable.some((item) => item.category === 'cpu'));
  assert.ok(viable.some((item) => item.category === 'motherboard'));
});

test('filterViableComponentsForStep (Option B lookahead): prevents multi-step dead-ends across categories', () => {
  // 3-hop lookahead test:
  // - i5-12400f (LGA1700) alone can use DDR4 (mb-asus-b760m, Micro-ATX) OR DDR5 (mb-msi-z790, ATX).
  // - DeepCool Matrexx 40 alone only accepts Micro-ATX / Mini-ITX boards (rejects ATX mb-msi-z790).
  // When user picks i5-12400f + Matrexx 40 (still BEFORE picking Motherboard!), the only viable
  // LGA1700 board left is mb-asus-b760m (DDR4), so RAM lookahead must automatically exclude DDR5!
  const viableCatalog = filterViableCatalog(COMPONENTS_CATALOG);
  const buildWithCpuAndMicroAtxCase: BuildConfiguration = {
    cpu: findPart('cpu-intel-i5-12400f'),
    motherboard: null,
    ram: null,
    cooler: null,
    gpu: null,
    storage: null,
    psu: null,
    case: findPart('case-deepcool-matrexx40'),
  };

  const viableRams = filterViableComponentsForStep(
    'ram',
    viableCatalog,
    buildWithCpuAndMicroAtxCase,
  );
  assert.ok(viableRams.length > 0, 'DDR4 RAM options should be available');
  assert.ok(
    viableRams.every((ram) => ram.specs.ramType === 'DDR4'),
    'Lookahead must exclude DDR5 RAM because the only LGA1700+DDR5 board is ATX and will not fit the Micro-ATX case',
  );
});
