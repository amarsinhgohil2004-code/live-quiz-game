const DEVELOPMENT_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://172.17.96.1:5173',
];

const isProduction = process.env.NODE_ENV === 'production';
const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean)
  .map(origin => {
    let parsed;
    try { parsed = new URL(origin); } catch {
      throw new Error(`CLIENT_URL contains an invalid origin: ${origin}`);
    }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.hostname.includes('*') || parsed.pathname !== '/' || parsed.search || parsed.hash) {
      throw new Error(`CLIENT_URL values must be origins without paths: ${origin}`);
    }
    return parsed.origin;
  });

if (isProduction && configuredOrigins.length === 0) {
  throw new Error('CLIENT_URL must contain the exact deployed frontend origin in production.');
}

const allowedOrigins = new Set([
  ...(isProduction ? [] : DEVELOPMENT_ORIGINS),
  ...configuredOrigins,
]);

function isOriginAllowed(origin) {
  // Requests without Origin are non-browser clients or same-origin traffic.
  return !origin || allowedOrigins.has(origin);
}

const corsOptions = {
  origin(origin, callback) {
    callback(null, isOriginAllowed(origin) ? origin || false : false);
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
  optionsSuccessStatus: 204,
};

module.exports = { allowedOrigins, corsOptions, isOriginAllowed };
