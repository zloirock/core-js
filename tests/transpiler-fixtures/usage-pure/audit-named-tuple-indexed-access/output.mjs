import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// Named tuple indexed access `[items: number[], label: string][0 | 1]` peels TSNamedTupleMember
// and selects the requested position: index `0` -> `_includesMaybeArray`, index `1` ->
// `_atMaybeString` / `_includesMaybeString`.
type Pair = [items: number[], label: string];
declare const t: Pair;
_includesMaybeArray(_ref = t[0]).call(_ref, 1);
_atMaybeString(_ref2 = t[1]).call(_ref2, 0);
declare const second: Pair[1];
_includesMaybeString(second).call(second, 'x');