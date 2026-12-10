import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _toFixedMaybeNumber from "@core-js/pure/actual/number/instance/to-fixed";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref, _ref2, _ref3, _ref4;
// Mapped type body `T[K][]` substitutes `K` per key and wraps each member type in an array:
// `r.x` / `r.y` narrow to Array, and element accesses `r.x[0]` (`number`) / `r.y[0]` (`string`)
// prove per-key `T[K]` substitution survived inside the array wrapper.
type Wrap<T> = { [K in keyof T]: T[K][] };
declare const r: Wrap<{
  x: number;
  y: string;
}>;
_atMaybeArray(_ref = r.x).call(_ref, 0);
_includesMaybeArray(_ref2 = r.y).call(_ref2, 'a');
_toFixedMaybeNumber(_ref3 = r.x[0]).call(_ref3, 2);
_atMaybeString(_ref4 = r.y[0]).call(_ref4, 0);