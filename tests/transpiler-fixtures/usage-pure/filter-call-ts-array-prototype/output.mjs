import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _filterMaybeArray from "@core-js/pure/actual/array/instance/filter";
// Parameter typed `number[]` rewrites `.filter` and `.at` directly to `array/instance/*` helpers in pure mode.
function f(x: number[]) {
  (_filterMaybeArray(x) || 0).call(x, Boolean);
  _atMaybeArray(x).call(x, 0);
}