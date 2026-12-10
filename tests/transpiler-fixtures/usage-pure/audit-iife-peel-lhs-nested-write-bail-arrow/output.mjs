import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// Positive control for LHS nested-write bail: a write to an unrelated binding (`other = 1`)
// inside a destructuring default does not mutate `arg`, so the IIFE still peels to `Object`
// and extracts `const gb = _Object$groupBy`.
let x;
let other = 0;
const okOtherWrite = (arg => {
  ({
    x = other = 1
  } = {});
  return arg;
})(Object);
const gb = _Object$groupBy;
export const r4 = gb([5], v => v);