const DEVELOPMENT_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://172.17.96.1:5173',
];

const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

const allowedOrigins = new Set([
  ...(process.env.NODE_ENV === 'production' ? [] : DEVELOPMENT_ORIGINS),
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
