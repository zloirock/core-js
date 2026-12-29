// A pre-polyfilled identity guard around a defaulted Number.MAX_SAFE_INTEGER destructure must stay
// unchanged on a second usage-pure pass instead of nesting a duplicate guard in the alternate.
import _Number$MAX_SAFE_INTEGER from "@core-js/pure/actual/number/max-safe-integer";
export function read(cond, custom) {
  var _ref;
  const N = cond ? Number : custom;
  const MAX_SAFE_INTEGER = N === Number ? _Number$MAX_SAFE_INTEGER : (_ref = N.MAX_SAFE_INTEGER) === void 0 ? 1 : _ref;
  return MAX_SAFE_INTEGER;
}
