// Polyfilled optional call followed by a non-optional member tail and a surviving optional `?.y`
// in plain declarations: Babel 7, Babel 8, and unplugin all parenthesize the guarded prefix as
// `(a == null ? void 0 : _at(a).call(a, -1).x)?.y`.
export function f(a, b, c) {
  const at = a?.at(-1).x?.y;
  const fl = b?.flat().x?.y;
  const fd = c?.findLast(Boolean).x?.y;
  return [at, fl, fd];
}
