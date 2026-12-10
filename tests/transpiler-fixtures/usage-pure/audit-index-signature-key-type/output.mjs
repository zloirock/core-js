import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// Mixed `[k: number]: string; [k: string]: number[]` index signatures: string key `m["x"]`
// selects the string signature (`_atMaybeArray`), while numeric key `m[0]` selects the number
// signature (`_includesMaybeString`).
interface M {
  // @ts-expect-error an index signature tsc refuses is the shape under test
  [k: number]: string;
  [k: string]: number[];
}
declare const m: M;
const a = _atMaybeArray(_ref = m["x"]).call(_ref, 0);
const b = _includesMaybeString(_ref2 = m[0]).call(_ref2, 'x');
export { a, b };