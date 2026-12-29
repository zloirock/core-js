import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _JSON$parse from "@core-js/pure/actual/json/parse";
import _Object$getPrototypeOf from "@core-js/pure/actual/object/get-prototype-of";
var _nativeglobalThis$Array = _globalThis.Array;
var _nativeArray$from = (_globalThis.Array || {}).from;
var _globalThis$ArrayWritten, _staticValue;
// The build must finish when extracting JSON.parse splits this declaration.
// The class captures its base before the field replaces Array, so the first
// call needs Array.from with the subclass as its receiver.
const replacement = class {};
export function read(items) {
  const parse = _JSON$parse;
  const List = class extends Array {
    static installed = (_staticValue = _globalThis.Array = replacement, _globalThis$ArrayWritten = true, _staticValue);
  };
  return (List != null && (!_globalThis$ArrayWritten || _Object$getPrototypeOf(List) === _nativeglobalThis$Array) && List.from === _nativeArray$from ? {
    from: _Array$from.bind(List)
  } : List).from(items, parse);
}