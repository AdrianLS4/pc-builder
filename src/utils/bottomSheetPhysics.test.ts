import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HALF_SHEET_RATIO,
  SHEET_MAX_BORDER_RADIUS,
  computeDraggedSheetHeight,
  computeSheetBorderRadius,
  getSnapHeightPx,
  resolveSheetSnapAction,
} from './bottomSheetPhysics';

test('getSnapHeightPx calculates half and full viewport heights', () => {
  assert.equal(getSnapHeightPx('half', 800), Math.round(800 * HALF_SHEET_RATIO));
  assert.equal(getSnapHeightPx('full', 800), 800);
});

test('computeDraggedSheetHeight tracks upward and downward drag within bounds', () => {
  // Dragging upward (negative deltaY) increases height
  assert.equal(
    computeDraggedSheetHeight({ startHeight: 464, deltaY: -120, viewportHeight: 800 }),
    584,
  );
  // Clamps at full viewportHeight
  assert.equal(
    computeDraggedSheetHeight({ startHeight: 464, deltaY: -500, viewportHeight: 800 }),
    800,
  );
  // Dragging downward reduces height and clamps at 0
  assert.equal(
    computeDraggedSheetHeight({ startHeight: 464, deltaY: 164, viewportHeight: 800 }),
    300,
  );
  assert.equal(
    computeDraggedSheetHeight({ startHeight: 464, deltaY: 900, viewportHeight: 800 }),
    0,
  );
});

test('computeSheetBorderRadius morphs smoothly from rounded at half to 0 at full screen', () => {
  assert.equal(computeSheetBorderRadius(464, 800), SHEET_MAX_BORDER_RADIUS);
  assert.equal(computeSheetBorderRadius(300, 800), SHEET_MAX_BORDER_RADIUS);
  assert.equal(computeSheetBorderRadius(800, 800), 0);

  const midHeight = (464 + 800) / 2;
  const midRadius = computeSheetBorderRadius(midHeight, 800);
  assert.ok(midRadius > 0 && midRadius < SHEET_MAX_BORDER_RADIUS);
});

test('resolveSheetSnapAction expands to full on upward drag or flick from half', () => {
  assert.equal(
    resolveSheetSnapAction({
      currentSnap: 'half',
      currentHeight: 600,
      viewportHeight: 800,
      deltaY: -136,
      velocityY: -0.1,
    }),
    'full',
  );
  assert.equal(
    resolveSheetSnapAction({
      currentSnap: 'half',
      currentHeight: 510,
      viewportHeight: 800,
      deltaY: -46,
      velocityY: -0.6,
    }),
    'full',
  );
});

test('resolveSheetSnapAction closes or stays half appropriately when dragging from half', () => {
  assert.equal(
    resolveSheetSnapAction({
      currentSnap: 'half',
      currentHeight: 430,
      viewportHeight: 800,
      deltaY: 34,
      velocityY: 0.1,
    }),
    'half',
  );
  assert.equal(
    resolveSheetSnapAction({
      currentSnap: 'half',
      currentHeight: 280,
      viewportHeight: 800,
      deltaY: 184,
      velocityY: 0.15,
    }),
    'close',
  );
});

test('resolveSheetSnapAction steps down from full to half or closes on deep/fast drag', () => {
  assert.equal(
    resolveSheetSnapAction({
      currentSnap: 'full',
      currentHeight: 620,
      viewportHeight: 800,
      deltaY: 180,
      velocityY: 0.2,
    }),
    'half',
  );
  assert.equal(
    resolveSheetSnapAction({
      currentSnap: 'full',
      currentHeight: 240,
      viewportHeight: 800,
      deltaY: 560,
      velocityY: 0.25,
    }),
    'close',
  );
  assert.equal(
    resolveSheetSnapAction({
      currentSnap: 'full',
      currentHeight: 500,
      viewportHeight: 800,
      deltaY: 300,
      velocityY: 1.4,
    }),
    'close',
  );
});
