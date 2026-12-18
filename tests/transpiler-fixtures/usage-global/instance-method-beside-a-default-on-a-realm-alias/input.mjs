// The global branch needs a callable Object.values alongside the default.
// The array branch needs the iterator method instead.
export function read(flag) {
  let g = { Object: [10, 20] };
  try { if (flag) g = globalThis; } catch {}
  const { Object: { values, extra = 1 } } = g;
  return flag ? [typeof values, extra] : [values.call([10, 20]).next().value, extra];
}
