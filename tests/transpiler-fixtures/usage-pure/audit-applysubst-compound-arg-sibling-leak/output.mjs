import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref, _ref2;
// chained generic alias `Outer<T> = Inner<T[]>; Inner<U> = U[]` at `Outer<string>` resolves to
// `string[][]`: `r.at(0)` (`_atMaybeArray`), `r[0].includes('x')` (`_includesMaybeArray`), and
// `r[0][0].at(0)` (`_atMaybeString`) lock both array nesting levels and the substituted `string`.
type Inner<U> = U[];
type Outer<T> = Inner<T[]>;
declare const r: Outer<string>;
_atMaybeArray(r).call(r, 0);
_includesMaybeArray(_ref = r[0]).call(_ref, 'x');
_atMaybeString(_ref2 = r[0][0]).call(_ref2, 0);