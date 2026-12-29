import "core-js/modules/es.number.constructor";
import "core-js/modules/es.number.max-safe-integer";
// A pre-polyfilled identity guard around a defaulted Number.MAX_SAFE_INTEGER destructure loads
// Number constructor and MAX_SAFE_INTEGER in usage-global without rewriting the guard.
import _Number$MAX_SAFE_INTEGER from "@core-js/pure/actual/number/max-safe-integer";
export function read(cond, custom) {
  var _ref;
  const N = cond ? Number : custom;
  const MAX_SAFE_INTEGER = N === Number ? _Number$MAX_SAFE_INTEGER : (_ref = N.MAX_SAFE_INTEGER) === void 0 ? 1 : _ref;
  return MAX_SAFE_INTEGER;
}