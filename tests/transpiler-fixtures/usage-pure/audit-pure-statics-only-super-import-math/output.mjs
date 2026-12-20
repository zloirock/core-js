import _Math$cbrt from "@core-js/pure/actual/math/cbrt";
import _Math$hypot from "@core-js/pure/actual/math/hypot";
// Static-entry reverse-mapping lock for statics-only owner `math` -> `Math`: although
// `@core-js/pure/actual/math` exports a non-constructible namespace object at runtime, static
// analysis still maps `super.cbrt` and `super.hypot` to `_Math$cbrt` / `_Math$hypot`.
import MyMath from '@core-js/pure/actual/math';
class Geom extends MyMath {
  static cubeRoot(n) {
    return _Math$cbrt(n);
  }
  static dist(...legs) {
    return _Math$hypot(...legs);
  }
}