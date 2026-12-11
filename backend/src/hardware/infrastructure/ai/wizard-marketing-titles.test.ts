import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GeminiBuildEvaluatorAdapter } from './llm.adapter.ts';

describe('WizardMarketingTitlesBatch', () => {
  it('generates compliant marketing titles with badge, title, and hook subtitle for builds', async () => {
    // Testing deterministic fallback when API key is empty
    const adapter = new GeminiBuildEvaluatorAdapter('');

    const builds = [
      {
        id: 'prop-budget-1',
        tier: 'budget' as const,
        cpu: 'AMD Ryzen 5 5600X',
        gpu: 'NVIDIA GeForce GTX 1650 4GB',
        ram: '16GB DDR4 3200MHz',
        storage: '500GB NVMe SSD',
        priceUsd: 720,
      },
      {
        id: 'prop-balanced-2',
        tier: 'balanced' as const,
        cpu: 'AMD Ryzen 5 7600',
        gpu: 'NVIDIA GeForce RTX 4060 8GB',
        ram: '32GB DDR5 6000MHz',
        storage: '1TB NVMe PCIe 4.0',
        priceUsd: 1072,
      },
      {
        id: 'prop-f1-1',
        tier: 'formula1' as const,
        cpu: 'AMD Ryzen 7 7800X3D',
        gpu: 'NVIDIA GeForce RTX 4080 Super 16GB',
        ram: '32GB DDR5 6000MHz',
        storage: '2TB NVMe PCIe 4.0',
        priceUsd: 1957,
      },
    ];

    const results = await adapter.generateMarketingTitles(builds);

    assert.equal(results.length, 3);

    // Rule 1 & 2: Budget tier has essential/fast badge and no tech jargon in title
    assert.equal(results[0].id, 'prop-budget-1');
    assert.equal(results[0].badge_superior, 'USO DIARIO RÁPIDO');
    assert.equal(results[0].titulo_principal, 'Línea Esencial — Fluidez Total');
    assert.ok(results[0].subtitulo_gancho.length > 10);

    // Rule 3: Balanced tier is ALTO RENDIMIENTO (not "moderado")
    assert.equal(results[1].id, 'prop-balanced-2');
    assert.equal(results[1].badge_superior, 'ALTO RENDIMIENTO');
    assert.equal(results[1].titulo_principal, 'Serie Pro — Alto Rendimiento');

    // Rule 4: Top tier is POTENCIA EXTREMA
    assert.equal(results[2].id, 'prop-f1-1');
    assert.equal(results[2].badge_superior, 'POTENCIA EXTREMA');
    assert.equal(results[2].titulo_principal, 'Serie Titan — Máximo Poder');
  });
});
