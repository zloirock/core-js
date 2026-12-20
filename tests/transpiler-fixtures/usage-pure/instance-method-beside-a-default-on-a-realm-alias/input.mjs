// Keep the array iterator and the adjacent default. The global branch
// selects Object.values before reading the defaulted property.
export function read(flag) {
  let g = { Object: [10, 20] };
  try { if (flag) g = globalThis; } catch {}
  const { Object: { values, extra = 1 } } = g;
  return flag ? [typeof values, extra] : [values.call([10, 20]).next().value, extra];
}
