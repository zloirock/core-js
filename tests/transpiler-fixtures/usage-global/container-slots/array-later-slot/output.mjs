import "core-js/modules/es.array.at";
// A later numeric key (`1`) selects the array element instead of slot 0 (`'ab'`),
// injecting only `es.array.at` (not `es.string.at`).
const laterSlot = function () {
  const {
    1: {
      at
    }
  } = ['ab', [6, 7]];
  return at;
}();
export { laterSlot };