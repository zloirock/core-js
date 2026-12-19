// The wrapper can publish its exports on a local object or the global object.
// Only a replacement of Object should override the Object.values polyfill.
export function read(key) {
  (function (root, factory) {
    const api = factory();
    for (const i in api) (typeof exports === 'object' ? exports : root)[i] = api[i];
  })(globalThis, () => ({ [key]: { values() { return [99]; } } }));
  let o;
  try { ({ Object: o } = globalThis); } finally {}
  return o.values({ x: 7 });
}
