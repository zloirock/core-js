import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _JSON$parse from "@core-js/pure/actual/json/parse";
import _Object$getPrototypeOf from "@core-js/pure/actual/object/get-prototype-of";
var _nativeglobalThis$Array = _globalThis.Array;
var _nativeArray$from = (_globalThis.Array || {}).from;
var _globalThis$ArrayWritten;
// A class captures its base while a neighboring pattern extracts JSON.parse.
// The build must succeed and supply the inherited Array.from with the subclass
// as its receiver even after a later replacement of the global.
const parse = _JSON$parse;
const C = class extends Array {};
export function read(x) {
  return (C != null && (!_globalThis$ArrayWritten || _Object$getPrototypeOf(C) === _nativeglobalThis$Array) && C.from === _nativeArray$from ? {
    from: _Array$from.bind(C)
  } : C).from(x);
}
export function patch(v) {
  _globalThis.Array = v, _globalThis$ArrayWritten = true;
}
export { parse };