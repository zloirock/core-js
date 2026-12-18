// The computed write reaches the stored global object. Use the Object.values
// polyfill for other keys and keep the replacement's method for Object.
export function read(key) {
  const box = { root: globalThis };
  (function (root) { root[key] = { values() { return [99]; } }; })(box.root);
  let O;
  try { ({ Object: O } = globalThis); } finally {}
  return O.values({ x: 7 });
}
