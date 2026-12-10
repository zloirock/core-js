import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Optional tuple length must equal `1 | 2` exactly: collapsing to `1`, `2`, or `number` flips `Exact` to `string`.
type Size = (readonly [number, string?])['length'];
type Exact = Size extends 1 | 2 ? 1 extends Size ? 2 extends Size ? number[] : string : string : string;
export function first(value: Exact) {
  return _atMaybeArray(value).call(value, 0);
}