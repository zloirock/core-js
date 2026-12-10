import _at from "@core-js/pure/actual/instance/at";
// Conditional reassignment of a locally-called default-param `x = [1, 2, 3]`:
// without `if (c) x = 'hello'`, `x.at(0)` narrows to `_atMaybeArray`; with it, bails to `_at`.
function viaDefaultParam(x = [1, 2, 3], c) {
  if (c) x = 'hello';
  return _at(x).call(x, 0);
}
export const r = viaDefaultParam(undefined, cond);