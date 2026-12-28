import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _JSON$parse from "@core-js/pure/actual/json/parse";
var _nativeglobalThis$Array = _globalThis.Array;
var _nativeArray$from = (_globalThis.Array || {}).from;
var _globalThis$ArrayWritten;
// Splitting the declaration at JSON.parse must leave the capture of Array in place.
// The build must succeed and supply Array.from for the saved constructor even if
// another call replaces the global before read runs.
const parse = _JSON$parse;
const S = Array;
export function read(x) {
  return (S != null && (!_globalThis$ArrayWritten || S === _nativeglobalThis$Array) && S.from === _nativeArray$from ? {
    from: _Array$from.bind(S)
  } : S).from(x);
}
export function patch(v) {
  _globalThis.Array = v, _globalThis$ArrayWritten = true;
}
export { parse };