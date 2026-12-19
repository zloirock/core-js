import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
// The push call appends one element. Reading the length observes the mutation.
const R = [];
function sink(value) {
  R[R.length] = value;
}
const out = [];
_pushMaybeArray(out).call(out, 1);
sink(out.length);
export { R as r };
export const effects = [];