// Nested claims settle before an enclosing extraction or synth copies their receiver.
const R = [];
function sink(value) {
  R[R.length] = value;
}
const {
  at
} = (() => {
  const {
    flat
  } = [[1], [2]];
  sink(flat.call([[1], [2]]).length);
  return [1, 2];
})();
sink(at.call([1, 2], -1));
export { R as r };
export const effects = [];
