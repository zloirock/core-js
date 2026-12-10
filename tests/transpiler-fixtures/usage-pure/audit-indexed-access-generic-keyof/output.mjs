import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// `pick<K extends keyof Items>(k: K): Items[K]` called with heterogeneous property types:
// arg-literal substitution resolves `pick('a')` to `string[]` (`_atMaybeArray`) and `pick('b')`
// to `string` (`_includesMaybeString`), rather than collapsing to `Items[keyof Items]`.
type Items = {
  a: string[];
  b: string;
};
declare function pick<K extends keyof Items>(k: K): Items[K];
_atMaybeArray(_ref = pick('a')).call(_ref, 0);
_includesMaybeString(_ref2 = pick('b')).call(_ref2, 'x');