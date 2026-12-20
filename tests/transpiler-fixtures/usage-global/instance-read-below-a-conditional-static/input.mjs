// The global branch needs Object.values to exist before reading at.
// The other branch extracts at from an array.
export function read(flag) {
  let g = { Object: { values: [10, 20] } };
  try { if (flag) g = globalThis; } catch {}
  const { Object: { values: { at } } } = g;
  return flag ? typeof at : at.call([10, 20], -1);
}
