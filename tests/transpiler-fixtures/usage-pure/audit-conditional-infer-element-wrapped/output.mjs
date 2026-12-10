import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// Inferred element `U` is substituted into the wrapped true branch `U[]`: `v.includes('a')` narrows
// to `_includesMaybeArray` and `v[0].at(0)` directly observes `U = string` (`_atMaybeString`).
type FlatOnce<T> = T extends (infer U)[] ? U[] : never;
declare const v: FlatOnce<string[]>;
_includesMaybeArray(v).call(v, 'a');
_atMaybeString(_ref = v[0]).call(_ref, 0);