import test from 'node:test';
import assert from 'node:assert/strict';
import { decryptSecret, encryptSecret, maskApiKey } from './secret-crypto.ts';

test('encryptSecret and decryptSecret round-trip cleanly with AES-256-GCM', async () => {
  const master = 'super-secret-jwt-key-for-testing-12345';
  const apiKey = 'AIzaSyDummyTestKeyForVerification987654321';

  const encrypted = await encryptSecret(apiKey, master);
  assert.ok(encrypted.startsWith('v1:'));
  assert.ok(!encrypted.includes(apiKey));

  const decrypted = await decryptSecret(encrypted, master);
  assert.equal(decrypted, apiKey);
});

test('decryptSecret returns null with wrong master key or tampered payload', async () => {
  const encrypted = await encryptSecret('AIzaSyTestSecretKey1234567890', 'master-secret-A-12345');
  assert.equal(await decryptSecret(encrypted, 'master-secret-B-99999'), null);
  assert.equal(await decryptSecret('invalid-payload', 'master-secret-A-12345'), null);
});

test('maskApiKey reveals only prefix and suffix', () => {
  assert.equal(maskApiKey('AIzaSyD1234567890wXYZ'), 'AIza••••••wXYZ');
  assert.equal(maskApiKey('short'), '••••••••');
});
