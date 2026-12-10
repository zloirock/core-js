import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref;
// `ReturnType<Fn<string>>` where `Fn<T> = () => T[]`: resolves both the outer array (`xs.at(0)`
// -> `_atMaybeArray`) and the substituted element type (`xs[0].includes('a')` -> `_includesMaybeString`).
type Fn<T> = () => T[];
declare const xs: ReturnType<Fn<string>>;
_atMaybeArray(xs).call(xs, 0);
_includesMaybeString(_ref = xs[0]).call(_ref, 'a');