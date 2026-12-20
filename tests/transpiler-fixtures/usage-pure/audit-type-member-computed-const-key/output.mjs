import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _entriesMaybeArray from "@core-js/pure/actual/array/instance/entries";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref, _ref2, _ref3;
// A type-literal member keyed by a computed const names the folded key, whether bound as a value
// init, a string-literal type (`declare const k: "cols"`), or a parenthesized literal type (`("flag")`).
// Every line uses a distinct multi-family method so losing any key narrows back to generic dispatch.
const arrKey = "rows";
declare const colKey: "cols";
declare const flagKey: "flag";
type Grid = {
  [arrKey]: number[];
  [colKey]: number[];
  [flagKey]: number[][];
  label: string;
};
declare const g: Grid;
export const r1 = _atMaybeArray(_ref = g.rows).call(_ref, 0);
export const r2 = _includesMaybeArray(_ref2 = g.cols).call(_ref2, 1);
export const r3 = _entriesMaybeArray(_ref3 = g.flag).call(_ref3);