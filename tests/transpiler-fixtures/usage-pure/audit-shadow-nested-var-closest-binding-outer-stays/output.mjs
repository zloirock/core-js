import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
// A nested-block `var A` inside `innerFn` shadows `A` locally without leaking out to the outer
// `globalThis` alias used in `outerStays`.
var A = _globalThis;
function innerFn() {
  {
    var A = 1;
  }
  return A;
}
export const outerStays = _Array$of(1);
export const innerStays = innerFn();