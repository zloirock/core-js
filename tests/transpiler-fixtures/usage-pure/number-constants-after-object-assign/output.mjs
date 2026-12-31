import _globalThis from "@core-js/pure/actual/global-this";
import _Number$EPSILON from "@core-js/pure/actual/number/epsilon";
import _Number$MAX_SAFE_INTEGER from "@core-js/pure/actual/number/max-safe-integer";
import _Number$MIN_SAFE_INTEGER from "@core-js/pure/actual/number/min-safe-integer";
import _Object$assign from "@core-js/pure/actual/object/assign";
var _nativeNumber$EPSILON = (_globalThis.Number || {}).EPSILON;
var _nativeNumber$MAX_SAFE_INTEGER = (_globalThis.Number || {}).MAX_SAFE_INTEGER;
var _nativeNumber$MIN_SAFE_INTEGER = (_globalThis.Number || {}).MIN_SAFE_INTEGER;
// Each read compares the live property with its initial value and uses the pure constant
// while they still match. Object.assign must not cause recursive rewriting.
export function install(value) {
  _Object$assign(Number, {
    EPSILON: value,
    MAX_SAFE_INTEGER: value,
    MIN_SAFE_INTEGER: value
  });
}
export function read() {
  var _ref, _ref2, _ref3;
  return [(_ref = Number.EPSILON) === _nativeNumber$EPSILON ? _Number$EPSILON : _ref, (_ref2 = Number.MAX_SAFE_INTEGER) === _nativeNumber$MAX_SAFE_INTEGER ? _Number$MAX_SAFE_INTEGER : _ref2, (_ref3 = Number.MIN_SAFE_INTEGER) === _nativeNumber$MIN_SAFE_INTEGER ? _Number$MIN_SAFE_INTEGER : _ref3];
}