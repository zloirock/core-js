// Keep at on the array branch. On IE 11 the global branch currently
// throws while extracting at because it misses the Object.values polyfill.
export function read(flag) {
  let g = { Object: { values: [10, 20] } };
  try { if (flag) g = globalThis; } catch {}
  const { Object: { values: { at } } } = g;
  return flag ? typeof at : at.call([10, 20], -1);
}
