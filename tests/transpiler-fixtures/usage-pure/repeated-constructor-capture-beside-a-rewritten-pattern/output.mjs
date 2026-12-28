import _globalThis from "@core-js/pure/actual/global-this";
import _JSON$parse from "@core-js/pure/actual/json/parse";
import _Map from "@core-js/pure/actual/map";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
var _nativeglobalThis$Map = _globalThis.Map;
var _nativeMap$groupBy = (_globalThis.Map || {}).groupBy;
var _globalThis$MapWritten;
// Splitting the declaration at JSON.parse must keep the capture inside the function.
// Supply Map.groupBy for the original Map, including after restoration, but call
// the replacement's own method while it occupies the global slot.
export function f(x) {
  const parse = _JSON$parse;
  const S = !_globalThis$MapWritten ? _Map : Map;
  return [parse, (S != null && (!_globalThis$MapWritten || S === _nativeglobalThis$Map) && S.groupBy === _nativeMap$groupBy ? {
    groupBy: _Map$groupBy
  } : S).groupBy(x, y => y)];
}
export function patch(v) {
  _globalThis.Map = v, _globalThis$MapWritten = true;
}