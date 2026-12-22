import test from 'node:test';
import assert from 'node:assert/strict';
import { getArticleDraftKey, mergeDetailedSpecs } from './editorDraftStorage.ts';

test('getArticleDraftKey creates distinct keys for new and existing articles', () => {
  assert.equal(getArticleDraftKey(null), 'mundoire_article_draft_v1:new');
  assert.equal(getArticleDraftKey('abc-123'), 'mundoire_article_draft_v1:abc-123');
});

test('mergeDetailedSpecs preserves user rows, fills empty values, and appends new unique rows', () => {
  const existing = [
    { label: 'Frecuencia', value: '180 Hz (editado)' },
    { label: 'Montaje VESA', value: '' },
  ];
  const incoming = [
    { label: 'frecuencia', value: '165 Hz' },
    { label: 'Montaje VESA', value: '100 x 100 mm' },
    { label: 'Tiempo de respuesta', value: '1 ms' },
  ];

  const merged = mergeDetailedSpecs(existing, incoming);
  assert.deepEqual(merged, [
    { label: 'Frecuencia', value: '180 Hz (editado)' },
    { label: 'Montaje VESA', value: '100 x 100 mm' },
    { label: 'Tiempo de respuesta', value: '1 ms' },
  ]);
});
