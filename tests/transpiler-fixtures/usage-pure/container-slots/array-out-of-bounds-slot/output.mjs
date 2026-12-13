// An out-of-bounds key has no known element; the nested pattern remains a native read
// (an in-bounds index 0 would rewrite `at` to `_atMaybeArray`).
const outOfBounds = function () {
  const {
    5: {
      at
    }
  } = [[12]];
  return at;
}();
export { outOfBounds };