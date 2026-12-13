import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _mapMaybeArray from "@core-js/pure/actual/array/instance/map";
// Parameter typed `number[]` rewrites `.map` and `.at` directly to `array/instance/*` helpers in pure mode.
function f(x: number[]) {
  (_mapMaybeArray(x) || 0).call(x, String);
  _atMaybeArray(x).call(x, 0);
}