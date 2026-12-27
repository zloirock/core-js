import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _JSON$parse from "@core-js/pure/actual/json/parse";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref, _ref2;
// The build must complete: a `const` alias of an enum shares its declaration with a static pattern that
// pure rewrites. The alias is still a closed `const`, so the reverse mapping stays a string: the string
// `at` for the enum read, the array `includes` for the unrelated field.
enum E {
  X
}
const o = {
  rows: [1]
};
_includesMaybeArray(_ref = o.rows).call(_ref, 1);
const parse = _JSON$parse;
const a = E;
_atMaybeString(_ref2 = E[0]).call(_ref2, 0);
export {};