import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type {
  CaseSpecs,
  CoolerSpecs,
  CpuSpecs,
  GpuSpecs,
  HardwareComponent,
  MotherboardSpecs,
  PsuSpecs,
  RamSpecs,
} from '../entities.ts';
import { GuardianAngelRuleEngine } from './rule-engine.ts';

const mockCpuAm5: HardwareComponent<CpuSpecs> = {
  id: 'cpu-1',
  sku: 'AMD-7800X3D',
  name: 'AMD Ryzen 7 7800X3D',
  brand: 'AMD',
  priceUsd: 399.99,
  stock: 10,
  specs: {
    category: 'CPU',
    socket: 'AM5',
    tdpWatts: 120,
    supportedRam: ['DDR5'],
    includesCooler: false,
    hasIntegratedGraphics: true,
  },
};

const mockMoboAm4Ddr4: HardwareComponent<MotherboardSpecs> = {
  id: 'mobo-1',
  sku: 'ASUS-B550',
  name: 'ASUS ROG Strix B550-F',
  brand: 'ASUS',
  priceUsd: 169.99,
  stock: 5,
  specs: {
    category: 'MOTHERBOARD',
    socket: 'AM4',
    formFactor: 'ATX',
    ramStandard: 'DDR4',
    ramSlots: 4,
    maxRamGb: 128,
    m2Slots: 2,
    sataPorts: 6,
    tdpWatts: 50,
  },
};

const mockMoboAm5Ddr5: HardwareComponent<MotherboardSpecs> = {
  id: 'mobo-2',
  sku: 'MSI-B650',
  name: 'MSI MAG B650 Tomahawk',
  brand: 'MSI',
  priceUsd: 219.99,
  stock: 8,
  specs: {
    category: 'MOTHERBOARD',
    socket: 'AM5',
    formFactor: 'ATX',
    ramStandard: 'DDR5',
    ramSlots: 4,
    maxRamGb: 192,
    m2Slots: 3,
    sataPorts: 6,
    tdpWatts: 55,
  },
};

const mockRamDdr5: HardwareComponent<RamSpecs> = {
  id: 'ram-1',
  sku: 'COR-DDR5-32',
  name: 'Corsair Vengeance 32GB (2x16GB) DDR5-6000',
  brand: 'Corsair',
  priceUsd: 114.99,
  stock: 15,
  specs: {
    category: 'RAM',
    standard: 'DDR5',
    modulesCount: 2,
    capacityPerModuleGb: 16,
    speedMhz: 6000,
    tdpWatts: 10,
  },
};

const mockGpu4090: HardwareComponent<GpuSpecs> = {
  id: 'gpu-1',
  sku: 'ROG-4090',
  name: 'ASUS ROG Strix RTX 4090',
  brand: 'ASUS',
  priceUsd: 1899.99,
  stock: 2,
  specs: {
    category: 'GPU',
    vramGb: 24,
    tdpWatts: 450,
    lengthMm: 357,
    recommendedPsuWatts: 850,
  },
};

const mockMiniItxCase: HardwareComponent<CaseSpecs> = {
  id: 'case-1',
  sku: 'NR200P',
  name: 'Cooler Master NR200P',
  brand: 'Cooler Master',
  priceUsd: 99.99,
  stock: 4,
  specs: {
    category: 'CASE',
    supportedFormFactors: ['Mini-ITX'],
    maxGpuLengthMm: 330,
    maxCoolerHeightMm: 155,
  },
};

const mockCooler: HardwareComponent<CoolerSpecs> = {
  id: 'cooler-1',
  sku: 'NH-D15',
  name: 'Noctua NH-D15',
  brand: 'Noctua',
  priceUsd: 109.99,
  stock: 7,
  specs: {
    category: 'COOLER',
    supportedSockets: ['AM4', 'AM5', 'LGA1700'],
    heightMm: 165,
    maxTdpCapacityWatts: 250,
    isLiquidAio: false,
    tdpWatts: 5,
  },
};

const mockWeakPsu: HardwareComponent<PsuSpecs> = {
  id: 'psu-1',
  sku: 'EVGA-500',
  name: 'EVGA 500W White',
  brand: 'EVGA',
  priceUsd: 49.99,
  stock: 10,
  specs: {
    category: 'PSU',
    wattage: 500,
    efficiencyRating: '80+ White',
    modular: false,
  },
};

describe('GuardianAngelRuleEngine ("Ángel de la Guarda")', () => {
  const engine = new GuardianAngelRuleEngine();

  it('blocks an i9-12900KF build without GPU, then clears the issue with a GPU', () => {
    const cpu: HardwareComponent<CpuSpecs> = {
      ...mockCpuAm5,
      name: 'Intel Core i9-12900KF',
      specs: { ...mockCpuAm5.specs, socket: 'LGA1700', hasIntegratedGraphics: false },
    };
    const missing = engine.validate({ name: 'Sin imagen', cpu });
    assert.equal(missing.isCompatible, false);
    assert.ok(missing.issues.some((issue) => issue.code === 'MISSING_DEDICATED_GPU'));
    assert.ok(!engine.validate({ name: 'Con imagen', cpu, gpu: mockGpu4090 })
      .issues.some((issue) => issue.code === 'MISSING_DEDICATED_GPU'));
    assert.ok(!engine.validate({ name: 'Video integrado', cpu: mockCpuAm5 })
      .issues.some((issue) => issue.code === 'MISSING_DEDICATED_GPU'));
  });

  it('blocks unverified CPU even when import claimed integrated graphics', () => {
    const cpu = { ...mockCpuAm5, name: 'New Ryzen Model 11950' };
    const report = engine.validate({ name: 'Unverified', cpu });
    assert.equal(report.isCompatible, false);
    assert.match(report.issues.find((issue) => issue.code === 'MISSING_DEDICATED_GPU')?.message ?? '', /No está confirmado/);
  });

  it('detects socket, RAM standard, physical dimensions, and power errors simultaneously', () => {
    const report = engine.validate({
      name: 'Broken Build',
      cpu: mockCpuAm5,
      motherboard: mockMoboAm4Ddr4,
      ram: [mockRamDdr5],
      gpu: mockGpu4090,
      pcCase: mockMiniItxCase,
      cooler: mockCooler,
      psu: mockWeakPsu,
    });

    assert.equal(report.isCompatible, false);
    const codes = report.issues.map((i) => i.code);

    assert.ok(codes.includes('SOCKET_MISMATCH_CPU_MOTHERBOARD'));
    assert.ok(codes.includes('RAM_STANDARD_MISMATCH_MOTHERBOARD'));
    assert.ok(codes.includes('CASE_FORM_FACTOR_INCOMPATIBLE'));
    assert.ok(codes.includes('GPU_TOO_LONG_FOR_CASE'));
    assert.ok(codes.includes('COOLER_TOO_TALL_FOR_CASE'));
    assert.ok(codes.includes('PSU_INSUFFICIENT_WATTAGE'));
  });

  it('approves a physically compatible build and calculates exact price and TDP', () => {
    const report = engine.validate({
      name: 'Valid AM5 Build',
      cpu: mockCpuAm5,
      motherboard: mockMoboAm5Ddr5,
      ram: [mockRamDdr5],
      cooler: mockCooler,
    });

    assert.equal(report.isCompatible, true);
    assert.equal(report.issues.length, 0);
    assert.equal(report.power.baseTdpWatts, 190); // 120 + 55 + 10 + 5
    assert.equal(report.totalPriceUsd, 844.96);
  });
});
