import test from 'node:test';
import assert from 'node:assert/strict';
import { createSecureId } from './secureId.js';

test('uses randomUUID when the runtime supports it', () => {
  assert.equal(createSecureId({ randomUUID: () => 'uuid-from-runtime' }), 'uuid-from-runtime');
});

test('creates a version 4 UUID with getRandomValues fallback', () => {
  const cryptoFallback = { getRandomValues: bytes => bytes.fill(0xab) };
  const id = createSecureId(cryptoFallback);
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('fails securely when cryptographic randomness is unavailable', () => {
  assert.throws(() => createSecureId({}), /Secure ID generation is unavailable/);
});
