import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDraggedSheetHeight,
  getSnapHeightPx,
  resolveSheetSnapAction,
} from './bottomSheetPhysics';

test('mobile sheet opens half-height, expands upward and closes downward', () => {
  const viewportHeight = 800;
  const half = getSnapHeightPx('half', viewportHeight);
  const full = getSnapHeightPx('full', viewportHeight);
  assert.ok(half < full);
  assert.equal(computeDraggedSheetHeight({ startHeight: half, deltaY: -120, viewportHeight }), half + 120);
  assert.equal(resolveSheetSnapAction({ currentSnap: 'half', currentHeight: half + 120, viewportHeight, deltaY: -120, velocityY: -0.4 }), 'full');
  assert.equal(resolveSheetSnapAction({ currentSnap: 'full', currentHeight: full - 120, viewportHeight, deltaY: 120, velocityY: 0.4 }), 'half');
  assert.equal(resolveSheetSnapAction({ currentSnap: 'half', currentHeight: half - 140, viewportHeight, deltaY: 140, velocityY: 0.4 }), 'close');
});
