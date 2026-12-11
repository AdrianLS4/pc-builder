import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  mapBackendAiEvaluationToUi,
  mapBackendComponentToUi,
  mapBackendValidationToUi,
  mapUiBuildToSelectionPayload,
  mapUiBuildToUpdatePayload,
} from './hardwareApi.ts';
import type { HardwareComponent, CpuSpecs } from '../../backend/src/hardware/domain/entities.ts';

describe('Frontend Anti-Corruption Layer (hardwareApi)', () => {
  it('maps backend discriminated union HardwareComponent to frontend ComponentItem', () => {
    const backendCpu: HardwareComponent<CpuSpecs> = {
      id: 'cpu-7800x3d',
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

    const uiItem = mapBackendComponentToUi(backendCpu);

    assert.equal(uiItem.id, 'cpu-7800x3d');
    assert.equal(uiItem.category, 'cpu');
    assert.equal(uiItem.priceUSD, 399.99);
    assert.equal(uiItem.specs.socket, 'AM5');
    assert.equal(uiItem.specs.ramType, 'DDR5');
    assert.equal(uiItem.specs.tdpWatts, 120);
  });

  it('maps backend validation report and UI selection payload accurately', () => {
    const uiReport = mapBackendValidationToUi({
      isCompatible: false,
      totalPriceUsd: 619.98,
      power: {
        baseTdpWatts: 175,
        recommendedPsuWatts: 550,
        currentPsuWatts: null,
        headroomPercentage: null,
      },
      issues: [
        {
          code: 'SOCKET_MISMATCH_CPU_MOTHERBOARD',
          severity: 'ERROR',
          message: 'Socket incompatible',
          affectedCategories: ['CPU', 'MOTHERBOARD'],
        },
      ],
    });

    assert.equal(uiReport.isCompatible, false);
    assert.equal(uiReport.hasErrors, true);
    assert.equal(uiReport.estimatedWattage, 175);
    assert.deepEqual(uiReport.issues[0]?.affectedComponents, ['cpu', 'motherboard']);

    const payload = mapUiBuildToSelectionPayload({
      cpu: {
        id: 'cpu-1',
        name: 'Ryzen',
        category: 'cpu',
        brand: 'AMD',
        priceUSD: 300,
        imageIcon: 'Cpu',
        specs: {},
        description: '',
      },
      motherboard: null,
      gpu: null,
      ram: null,
      storage: null,
      cooler: null,
      psu: null,
      case: null,
    });

    assert.equal(payload.cpuId, 'cpu-1');
    assert.equal('motherboardId' in payload, false);
  });

  it('maps backend AI evaluation with catalog recommendations to UI contract', () => {
    const uiEval = mapBackendAiEvaluationToUi({
      scoreOutOf10: 9.5,
      tierLabel: 'High-End 1440p / 4K',
      verdictSummary: 'Excelente configuración para 4K.',
      gamingAndWorkloads: ['4K Ultra Ray Tracing'],
      bottleneckAnalysis: 'Sin cuello de botella.',
      upgradeEase: 'AM5 actualizable hasta 2027+.',
      catalogRecommendations: [
        {
          category: 'MOTHERBOARD',
          recommendedComponentId: 'mobo-am5',
          recommendedComponentName: 'MSI MAG B650 Tomahawk WiFi',
          priceUsd: 219.99,
          reason: 'Compatible con socket AM5',
        },
      ],
    });

    assert.equal(uiEval.scoreOutOf10, 9.5);
    assert.equal(uiEval.parael10, undefined);
    assert.equal(uiEval.catalogRecommendations[0]?.category, 'motherboard');
    assert.equal(uiEval.catalogRecommendations[0]?.recommendedComponentId, 'mobo-am5');
  });

  it('maps backend AI evaluation parael10 payload accurately when provided', () => {
    const uiEval = mapBackendAiEvaluationToUi({
      scoreOutOf10: 8.8,
      tierLabel: 'Sweetspot 1440p',
      verdictSummary: 'Muy buen balance general.',
      gamingAndWorkloads: ['1440p Alto fluido'],
      bottleneckAnalysis: 'Sin cuello relevante.',
      upgradeEase: 'Plataforma AM5 vigente.',
      parael10: {
        necesario: true,
        recomendacion: 'Pasá de SSD SATA a M.2 NVMe PCIe 4.0 para redondear el 10/10.',
      },
      catalogRecommendations: [],
    });

    assert.deepEqual(uiEval.parael10, {
      necesario: true,
      recomendacion: 'Pasá de SSD SATA a M.2 NVMe PCIe 4.0 para redondear el 10/10.',
    });
  });

  it('maps PATCH update payload explicitly clearing removed slots to null or empty arrays', () => {
    const payload = mapUiBuildToUpdatePayload(
      {
        cpu: {
          id: 'cpu-1',
          name: 'Ryzen 5 7600',
          brand: 'AMD',
          category: 'cpu',
          priceUSD: 199,
          specs: { socket: 'AM5' },
          description: '',
          imageIcon: 'Cpu',
        },
        motherboard: null,
        gpu: null,
        ram: null,
        storage: null,
        cooler: null,
        psu: null,
        case: null,
      },
      { name: 'Updated Build', includeAssemblyService: true },
    );

    assert.equal(payload.cpuId, 'cpu-1');
    assert.equal(payload.motherboardId, null);
    assert.equal(payload.coolerId, null);
    assert.deepEqual(payload.ramIds, []);
    assert.deepEqual(payload.storageIds, []);
    assert.equal(payload.name, 'Updated Build');
    assert.equal(payload.includeAssemblyService, true);
  });

  it('includes silent targetBudgetUsd only when derived from Wizard and omits for manual builds', () => {
    const minimalBuild = {
      cpu: null,
      motherboard: null,
      gpu: null,
      ram: null,
      storage: null,
      cooler: null,
      psu: null,
      case: null,
    };

    const wizardPayload = mapUiBuildToSelectionPayload(minimalBuild, {
      name: 'Wizard PC',
      targetBudgetUsd: 1100,
    });
    const manualPayload = mapUiBuildToSelectionPayload(minimalBuild, {
      name: 'Manual PC',
      targetBudgetUsd: null,
    });

    assert.equal(wizardPayload.targetBudgetUsd, 1100);
    assert.equal('targetBudgetUsd' in manualPayload, false);
  });

  it('sanitizes poisoned Intel CPU specs that wrongly carry AMD AM5 socket from legacy imports', () => {
    const poisonedIntelCpu = {
      id: '2d89cf3b-e0af-400e-a3dc-559383bfdbc4',
      sku: 'BX80677I77700',
      name: 'PROCESADOR INTEL® CORE™ I7-7700 CACHÉ DE 8M, HASTA 4,20 GHZ BLISTER',
      brand: 'INTEL',
      priceUsd: 95,
      stock: 10,
      specs: {
        category: 'CPU' as const,
        socket: 'AM5' as const,
        tdpWatts: 65,
        supportedRam: ['DDR5' as const],
        includesCooler: false,
        hasIntegratedGraphics: true,
      },
    };

    const mapped = mapBackendComponentToUi(poisonedIntelCpu);
    assert.equal(mapped.specs.socket, 'LGA1151');
    assert.deepEqual(mapped.specs.supportedRam, ['DDR4']);
    assert.equal(mapped.specs.ramType, 'DDR4');
  });
});
