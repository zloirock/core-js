import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _at from "@core-js/pure/actual/instance/at";
// Polyfilled optional call followed by a non-optional member tail and a surviving optional `?.y`
// in plain declarations: Babel 7, Babel 8, and unplugin all parenthesize the guarded prefix as
// `(a == null ? void 0 : _at(a).call(a, -1).x)?.y`.
export function f(a, b, c) {
  const at = (a == null ? void 0 : _at(a).call(a, -1).x)?.y;
  const fl = (b == null ? void 0 : _flatMaybeArray(b).call(b).x)?.y;
  const fd = (c == null ? void 0 : (_findLastMaybeArray(c) || 0).call(c, Boolean).x)?.y;
  return [at, fl, fd];
}