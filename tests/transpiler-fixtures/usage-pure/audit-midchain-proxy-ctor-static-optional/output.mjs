import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
import _Map from "@core-js/pure/actual/map/constructor";
import _Set from "@core-js/pure/actual/set/constructor";
var _ref, _ref2;
// Optional chaining on a proxy-global constructor consumed mid-chain by a plain property and
// an instance method (`globalThis.Map?.list.at(0)` / `g.Set?.foo.flat()`): the constructor
// polyfill is always defined, so Babel and unplugin both collapse the dead `?.` to `_Map.list`
// and `_Set.foo`.
let g = _globalThis;
export const a = _at(_ref = _Map.list).call(_ref, 0);
export const b = _flatMaybeArray(_ref2 = _Set.foo).call(_ref2);