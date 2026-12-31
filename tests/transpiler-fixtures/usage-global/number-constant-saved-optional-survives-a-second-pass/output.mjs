import "core-js/modules/es.global-this";
import "core-js/modules/es.number.constructor";
import "core-js/modules/es.number.max-safe-integer";
// A pre-polyfilled optional read of Number.MAX_SAFE_INTEGER on a saved Number alias after a global
// write loads globalThis, Number constructor and MAX_SAFE_INTEGER in usage-global.
import _globalThis from "@core-js/pure/actual/global-this";
import _Number$MAX_SAFE_INTEGER from "@core-js/pure/actual/number/max-safe-integer";
var _nativeglobalThis$Number = _globalThis.Number;
var _nativeNumber$MAX_SAFE_INTEGER = (_globalThis.Number || {}).MAX_SAFE_INTEGER;
var _globalThis$NumberWritten;
const N = Number;
export function install(value) {
  _globalThis.Number = value, _globalThis$NumberWritten = true;
}
export function read() {
  return (N, N == null ? N : N != null && (!_globalThis$NumberWritten || N === _nativeglobalThis$Number) && N.MAX_SAFE_INTEGER === _nativeNumber$MAX_SAFE_INTEGER ? {
    MAX_SAFE_INTEGER: _Number$MAX_SAFE_INTEGER
  } : N)?.MAX_SAFE_INTEGER;
}