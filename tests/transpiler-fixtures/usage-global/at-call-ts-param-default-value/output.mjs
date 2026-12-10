import "core-js/modules/es.array.at";
// Parameter default value `= []` (without a redundant `: number[]` annotation) narrows `x.at(-1)` to `es.array.at`.
function foo(x = []) {
  x.at(-1);
}