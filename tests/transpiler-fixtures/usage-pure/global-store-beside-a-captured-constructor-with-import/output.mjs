import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _JSON$parse from "@core-js/pure/actual/json/parse";
// The build must finish even when a dependency can call read before module
// initialization. The saved Array needs its own from after the global write.
import './setup.mjs';
var _nativeglobalThis$Array = _nativeglobalThis$Array || [_globalThis.Array];
var _nativeArray$from = _nativeArray$from || [(_globalThis.Array || {}).from];
var _globalThis$ArrayWritten, _staticValue;
export function read(value, items) {
  _nativeArray$from = _nativeArray$from || [(_globalThis.Array || {}).from];
  _nativeglobalThis$Array = _nativeglobalThis$Array || [_globalThis.Array];
  const parse = _JSON$parse;
  const Saved = Array;
  const stored = (_staticValue = _globalThis.Array = value, _globalThis$ArrayWritten = true, _staticValue);
  return [((_nativeglobalThis$Array = _nativeglobalThis$Array || [_globalThis.Array], Saved != null && (!_globalThis$ArrayWritten || Saved === _nativeglobalThis$Array[0])) && (_nativeArray$from = _nativeArray$from || [(_globalThis.Array || {}).from], Saved.from === _nativeArray$from[0]) ? {
    from: _Array$from.bind(Saved)
  } : Saved).from(items, parse), stored];
}