export function normalizeApiBase(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('VITE_API_URL must be configured with the backend origin.');
  }

  const base = value.trim().replace(/\/+$/, '').replace(/(?:\/api)+$/i, '');
  if (!base) throw new Error('VITE_API_URL must include a backend origin.');
  return base;
}
