// Keep the array iterator method and the adjacent default. On the global
// branch the missing Object.values polyfill leaves values undefined on IE 11.
export function read(flag) {
  let g = { Object: [10, 20] };
  try { if (flag) g = globalThis; } catch {}
  const { Object: { values, extra = 1 } } = g;
  return flag ? [typeof values, extra] : [values.call([10, 20]).next().value, extra];
}
