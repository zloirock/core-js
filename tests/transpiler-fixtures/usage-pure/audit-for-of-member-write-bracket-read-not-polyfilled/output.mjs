import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// `for (arr.at of items)` rebinds `arr.at` each iteration on an array receiver, so a body read
// of the same slot in bracket form (`arr['at']`) must be recognized as that write target
// (cross-form match: dot write vs bracket read) and left un-polyfilled, while `other.at(0)`
// still narrows to `_atMaybeArray`.
let items = [],
  arr = [1],
  other = [1, 2];
for (arr.at of items) {
  use(arr['at']);
}
_atMaybeArray(other).call(other, 0);