// The nested binding can select the original Object, its replacement or
// a local object. Only the original constructor needs the static polyfill.
export function read(key, pick) {
  globalThis[key] = { values() { return [99]; } };
  let g = { Object: { values() { return [42]; } } };
  try { if (pick) g = globalThis; } catch {}
  const target = {};
  ({ Object: { values: target.fn } } = g);
  return target.fn({ x: 7 });
}
