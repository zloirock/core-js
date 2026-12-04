import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
// Nested claims settle before an enclosing extraction or synth copies their receiver.
const R = [];
function sink(value) {
  R[R.length] = value;
}
const at = _atMaybeArray((() => {
  const flat = _flatMaybeArray([[1], [2]]);
  sink(flat.call([[1], [2]]).length);
  return [1, 2];
})());
sink(at.call([1, 2], -1));
export { R as r };
export const effects = [];