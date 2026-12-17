import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAnnotationPath, type AnnotationType } from './annotation-text.tsx';

test('buildAnnotationPath returns empty string when measured box is zero-sized', () => {
  assert.equal(buildAnnotationPath('underline', 0, 20), '');
  assert.equal(buildAnnotationPath('box', 80, 0), '');
  assert.equal(buildAnnotationPath('circle', -5, 24), '');
});

test('buildAnnotationPath produces deterministic hand-drawn SVG paths for all variants', () => {
  const types: AnnotationType[] = ['underline', 'circle', 'box', 'strike'];

  for (const type of types) {
    const first = buildAnnotationPath(type, 120, 28, 5);
    const second = buildAnnotationPath(type, 120, 28, 5);

    assert.ok(first.startsWith('M '), `expected valid SVG move command for ${type}`);
    assert.equal(first, second, `expected deterministic path for ${type}`);
    assert.ok(
      first.includes(' C ') || first.includes(' Q '),
      `expected curved hand-drawn segments for ${type}`,
    );
  }
});
