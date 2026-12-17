import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getImageLimitsForKind,
  toWebpFileName,
  validateArticleImagesCount,
} from './imageWebpConverter.ts';

test('getImageLimitsForKind returns 1-2 for COMPONENT and 1-8 for PERIPHERAL', () => {
  assert.deepEqual(getImageLimitsForKind('COMPONENT'), { min: 1, max: 2 });
  assert.deepEqual(getImageLimitsForKind('PERIPHERAL'), { min: 1, max: 8 });
});

test('validateArticleImagesCount enforces min 1 and per-kind maximums', () => {
  assert.equal(validateArticleImagesCount('COMPONENT', 0).valid, false);
  assert.equal(validateArticleImagesCount('COMPONENT', 1).valid, true);
  assert.equal(validateArticleImagesCount('COMPONENT', 2).valid, true);
  assert.equal(validateArticleImagesCount('COMPONENT', 3).valid, false);

  assert.equal(validateArticleImagesCount('PERIPHERAL', 0).valid, false);
  assert.equal(validateArticleImagesCount('PERIPHERAL', 1).valid, true);
  assert.equal(validateArticleImagesCount('PERIPHERAL', 8).valid, true);
  assert.equal(validateArticleImagesCount('PERIPHERAL', 9).valid, false);
});

test('toWebpFileName replaces existing extension with .webp cleanly', () => {
  assert.equal(toWebpFileName('rtx-4070.png'), 'rtx-4070.webp');
  assert.equal(toWebpFileName('photo.JPG'), 'photo.webp');
  assert.equal(toWebpFileName('keyboard'), 'keyboard.webp');
});
