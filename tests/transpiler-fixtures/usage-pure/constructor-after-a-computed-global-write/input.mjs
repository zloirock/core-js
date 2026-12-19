// The final assignment captures Object after the computed write.
// Use the polyfill only when it captures the original constructor.
export function read(key) {
  globalThis[key] = { values() { return [99]; } };
  let O;
  try { ({ items: O } = globalThis); } finally { ({ Object: O } = globalThis); }
  return O.values({ x: 7 });
}
