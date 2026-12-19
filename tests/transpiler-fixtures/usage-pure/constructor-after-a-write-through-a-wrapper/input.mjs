// The wrapper can replace Object with its factory result. Keep the
// replacement's method and still supply Object.values for unrelated keys.
export function read(key) {
  function make() {
    return { values() { return [99]; } };
  }
  (function (root, factory) {
    root[key] = factory();
  })(globalThis, make);
  let O;
  try { ({ Object: O } = globalThis); } finally {}
  return O.values({ x: 7 });
}
