// Keep at on the array branch. On the global branch the nested receiver
// is the Object.values function, whose at property is absent.
export function read(flag) {
  let g = { Object: { values: [10, 20] } };
  try { if (flag) g = globalThis; } catch {}
  const { Object: { values: { at } } } = g;
  return flag ? typeof at : at.call([10, 20], -1);
}
