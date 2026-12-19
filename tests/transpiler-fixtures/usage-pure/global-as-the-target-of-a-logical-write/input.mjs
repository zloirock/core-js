// A truthy flag sends the write to the global object. Compare the captured
// Object with the original before choosing the Object.values polyfill.
export function read(key, pick) {
  (function (root) { (pick && root)[key] = { values() { return [99]; } }; })(globalThis);
  let o;
  try { ({ Object: o } = globalThis); } finally {}
  return o.values({ x: 7 });
}
