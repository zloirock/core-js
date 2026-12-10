import _Array$of from "@core-js/pure/actual/array/of";
import _Map from "@core-js/pure/actual/map/constructor";
// A harvested side-effecting prefix keeps its own nested polyfill rewrites: `eff(Map)` rewrites
// to `eff(_Map)` ahead of `_Array$of`.
function eff(v) {
  return v;
}
export const effectPrefix = (eff(_Map), _Array$of)(4);