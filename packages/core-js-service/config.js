export const CACHE_CONTROL = 'public, max-age=31536000, immutable, no-transform';
export const CONTENT_TYPE = 'text/javascript; charset=utf-8';

export const ROUTE_DEFAULT = '/__core-js';

export const DELIVERY_MODES = ['bundle', 'fixed'];
export const DELIVERY_DEFAULT = 'bundle';
// Keep the fixed script name outside the bundle ID namespace.
export const SCRIPT_NAME = 'polyfills.js';

// Break ties between equal encoding weights.
export const ENCODING_PREFERENCE = ['br', 'gzip', 'identity'];

// Without Accept-Encoding, keep Brotli as a last resort for compatibility with older clients.
export const ABSENT_ENCODING_PREFERENCE = ['gzip', 'identity', 'br'];

export const COMPRESSION_DEFAULT = { identity: true, gzip: true };

export const RETAIN_DEFAULT = 1;

// Ignore oversized headers in full. Truncation can change an encoding weight or version token.
export const HEADER_LIMIT = 1024;
