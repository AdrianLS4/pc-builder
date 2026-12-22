import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSpecSuggesterSystemPrompt,
  parseSpecSuggestionResponse,
} from './spec-suggester.ts';

test('buildSpecSuggesterSystemPrompt includes peripheral-specific checklist for MONITOR', () => {
  const prompt = buildSpecSuggesterSystemPrompt({
    name: 'Monitor LG UltraGear 27" 165Hz',
    brand: 'LG',
    itemKind: 'PERIPHERAL',
    category: 'PERIPHERAL',
    peripheralCategory: 'MONITOR',
  });

  assert.match(prompt, /Frecuencia de actualización/);
  assert.match(prompt, /Tiempo de respuesta/);
  assert.match(prompt, /Montaje VESA/);
});

test('parseSpecSuggestionResponse cleans markdown fences, deduplicates labels, and filters N/A', () => {
  const raw = `\`\`\`json
  {
    "highlights": ["- Panel IPS de 27 pulgadas", "• 165 Hz para juegos fluidos"],
    "detailedSpecs": [
      { "label": "Tamaño de pantalla", "value": "27 pulgadas" },
      { "label": "tamaño de pantalla", "value": "duplicado" },
      { "label": "Brillo", "value": "N/A" },
      { "label": "Frecuencia", "value": "165 Hz" }
    ],
    "technicalFields": {}
  }
  \`\`\``;

  const parsed = parseSpecSuggestionResponse(raw);
  assert.deepEqual(parsed.highlights, [
    'Panel IPS de 27 pulgadas',
    '165 Hz para juegos fluidos',
  ]);
  assert.deepEqual(parsed.detailedSpecs, [
    { label: 'Tamaño de pantalla', value: '27 pulgadas' },
    { label: 'Frecuencia', value: '165 Hz' },
  ]);
});
