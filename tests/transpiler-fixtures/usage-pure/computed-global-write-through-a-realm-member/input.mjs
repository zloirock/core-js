// In a browser window the wrapper can replace Object through its argument.
// Keep its method and supply Object.values when the write hits another key.
export function read(key) {
  (function (root) { root[key] = { values() { return [99]; } }; })(globalThis.window);
  let O;
  try { ({ Object: O } = globalThis); } finally {}
  return O.values({ x: 7 });
}
