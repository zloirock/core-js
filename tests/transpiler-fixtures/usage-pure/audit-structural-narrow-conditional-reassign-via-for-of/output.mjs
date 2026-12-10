import _includes from "@core-js/pure/actual/instance/includes";
// Conditional reassignment inside a `for-of` loop over a known array-of-arrays literal:
// without `if (c) x = 'hello'`, `x.includes(2)` narrows to `_includesMaybeArray`; with it,
// the narrow bails to generic `_includes`.
export function viaForOf(c) {
  for (let x of [[1, 2], [3, 4]]) {
    if (c) x = 'hello';
    return _includes(x).call(x, 2);
  }
}