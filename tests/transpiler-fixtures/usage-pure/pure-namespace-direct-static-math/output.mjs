import _Math$cbrt from "@core-js/pure/actual/math/cbrt";
import _Math$hypot from "@core-js/pure/actual/math/hypot";
// Statics-only `math` pure namespace entry maps back to `Math`; two distinct numeric
// polyfills (`cbrt`, `hypot`) verify each call routes to its own import without cross-talk.
// `@core-js/pure/actual/math` exports a namespace object, not a constructor.
import MyMath from '@core-js/pure/actual/math';
export function cubeRoot(n) {
  return _Math$cbrt(n);
}
export function dist(...legs) {
  return _Math$hypot(...legs);
}