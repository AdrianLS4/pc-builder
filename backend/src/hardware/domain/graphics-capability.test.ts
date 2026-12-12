import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getGraphicsCapability } from './graphics-capability.ts';

test('unknown CPU requires GPU even when automatic extraction claims integrated graphics', () => {
  assert.equal(getGraphicsCapability('AMD Ryzen 9 11950X', true), 'unverified');
  assert.equal(getGraphicsCapability('Intel Core Ultra 999 Future', true), 'unverified');
  assert.equal(getGraphicsCapability('Intel Core i9-12900KF', true), 'dedicated-required');
  assert.equal(getGraphicsCapability('AMD Ryzen 5 5600X', true), 'dedicated-required');
});

test('verified integrated models can omit GPU unless explicit specs contradict them', () => {
  assert.equal(getGraphicsCapability('AMD Ryzen 5 7600', true), 'integrated');
  assert.equal(getGraphicsCapability('AMD Ryzen 7 7800X3D'), 'integrated');
  assert.equal(getGraphicsCapability('PROCESADOR AMD RYZEN™ 5 9600X AM5'), 'integrated');
  assert.equal(getGraphicsCapability('Intel Core i7-14700K'), 'integrated');
  assert.equal(getGraphicsCapability('Intel Core i7-14700K', false), 'dedicated-required');
});
