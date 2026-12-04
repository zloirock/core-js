import _Array$of from "@core-js/pure/actual/array/of";
// A sequence in the parameter default runs its effect before selecting Array.of.
const R = [];
function sink(value) {
  R[R.length] = value;
}
function f({
  of
} = (sink(0), {
  of: _Array$of
})) {
  return typeof of;
}
sink(f());
export { R as r };
export const effects = [];