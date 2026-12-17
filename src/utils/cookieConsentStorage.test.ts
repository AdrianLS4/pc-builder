import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCookieConsent,
  parseCookieConsent,
} from './cookieConsentStorage.ts';

test('parseCookieConsent returns null for empty or invalid payloads', () => {
  assert.equal(parseCookieConsent(null), null);
  assert.equal(parseCookieConsent(''), null);
  assert.equal(parseCookieConsent('{invalid-json'), null);
  assert.equal(parseCookieConsent('[]'), null);
});

test('parseCookieConsent enforces necessary=true and normalizes optional flags', () => {
  const parsed = parseCookieConsent(
    JSON.stringify({
      necessary: false,
      preferences: true,
      analytics: false,
      updatedAt: '2026-12-14T12:00:00.000Z',
    }),
  );

  assert.deepEqual(parsed, {
    necessary: true,
    preferences: true,
    analytics: false,
    updatedAt: '2026-12-14T12:00:00.000Z',
  });
});

test('buildCookieConsent timestamps and enforces strictly necessary flag', () => {
  const fixedDate = new Date('2026-12-14T15:30:00.000Z');
  const consent = buildCookieConsent({ preferences: true, analytics: true }, fixedDate);

  assert.deepEqual(consent, {
    necessary: true,
    preferences: true,
    analytics: true,
    updatedAt: '2026-12-14T15:30:00.000Z',
  });
});
