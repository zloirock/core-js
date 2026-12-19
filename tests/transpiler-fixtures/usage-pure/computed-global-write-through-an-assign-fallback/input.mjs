// Object.assign can publish a replacement on the global object through
// a fallback target. Other keys must leave the Object.values polyfill available.
export function read(key) {
  function install(root, lib) {
    Object.assign(root || {}, lib);
  }
  install(globalThis, { [key]: { values() { return [99]; } } });
  let o;
  try { ({ Object: o } = globalThis); } finally {}
  return o.values({ x: 7 });
}
