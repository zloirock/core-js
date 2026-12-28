import _globalThis from "@core-js/pure/actual/global-this";
import _JSON$parse from "@core-js/pure/actual/json/parse";
import _Map from "@core-js/pure/actual/map";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
import _Object$getPrototypeOf from "@core-js/pure/actual/object/get-prototype-of";
var _ref;
var _nativeglobalThis$Map = _globalThis.Map;
var _globalThis$windowWritten;
// The base is read through `window`, which another function can replace, so its node is rewritten before the class body.
// The build must succeed and supply Map.groupBy for the base captured ahead of the replacement below the class.
const parse = _JSON$parse;
const C = class extends (_ref = !_globalThis$windowWritten ? _globalThis : window, _ref === _globalThis ? _Map : _ref.Map) {
  static read(x) {
    return (C != null && _Object$getPrototypeOf(C) === _nativeglobalThis$Map ? {
      groupBy: _Map$groupBy
    } : C).groupBy(x, y => y);
  }
};
_globalThis.Map = class {};
export function patch(v) {
  _globalThis.window = v, _globalThis$windowWritten = true;
}
export function read(x) {
  return parse(C.read(x).size);
}