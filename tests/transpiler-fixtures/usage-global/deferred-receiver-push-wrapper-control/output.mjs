import "core-js/modules/es.array.push";
// The push call appends one element. Reading the length observes the mutation.
const R = [];
function sink(value) {
  R[R.length] = value;
}
const out = [];
out.push(1);
sink(out.length);
export { R as r };
export const effects = [];