import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// An undecidable conditional `T extends { tag: 1 } ? null : number[]` strips the `null` branch in
// value-position dispatch, narrowing `a?.at(0)` to `_atMaybeArray`.
type Wrap<T> = T extends {
  tag: 1;
} ? null : number[];
export function f<T>(a: Wrap<T>) {
  return a == null ? void 0 : _atMaybeArray(a).call(a, 0);
}