import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeApiBase } from './apiUrl.js';

test('normalizes service origins with or without a trailing /api', () => {
  assert.equal(normalizeApiBase('https://quiz-api.onrender.com'), 'https://quiz-api.onrender.com');
  assert.equal(normalizeApiBase('https://quiz-api.onrender.com/'), 'https://quiz-api.onrender.com');
  assert.equal(normalizeApiBase('https://quiz-api.onrender.com/api'), 'https://quiz-api.onrender.com');
  assert.equal(normalizeApiBase('https://quiz-api.onrender.com/api/api/'), 'https://quiz-api.onrender.com');
});

test('rejects an empty API base', () => {
  assert.throws(() => normalizeApiBase(''), /VITE_API_URL must be configured/);
});
