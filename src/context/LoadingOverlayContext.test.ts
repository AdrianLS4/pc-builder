import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAsymptoticProgress,
  computeTransitionProgress,
} from './LoadingOverlayContext.tsx';

test('computeAsymptoticProgress rises naturally and never reaches 100% before task completes', () => {
  assert.equal(computeAsymptoticProgress(0), 0);
  const p500 = computeAsymptoticProgress(500);
  const p1500 = computeAsymptoticProgress(1500);
  const p8000 = computeAsymptoticProgress(8000);

  assert.ok(p500 > 25 && p500 < 50, `expected ~34% at 500ms, got ${p500}`);
  assert.ok(p1500 > p500 && p1500 < 80, `expected ~68% at 1500ms, got ${p1500}`);
  assert.ok(p8000 <= 90, `must cap at <=90% while waiting, got ${p8000}`);
});

test('computeTransitionProgress eases smoothly from 0% to 100% over durationMs', () => {
  assert.equal(computeTransitionProgress(0, 1200), 0);
  const mid = computeTransitionProgress(600, 1200);
  assert.ok(Math.abs(mid - 50) < 0.01);
  assert.equal(computeTransitionProgress(1200, 1200), 100);
  assert.equal(computeTransitionProgress(2000, 1200), 100);
});
