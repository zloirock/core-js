// A nested-block `var A` inside `innerFn` shadows `A` locally without leaking out to the outer
// `globalThis` alias used in `outerStays`.
var A = globalThis;
function innerFn() {
  { var A = 1; }
  return A;
}
export const outerStays = A.Array.of(1);
export const innerStays = innerFn();
