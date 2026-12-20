import _atMaybeArray from "@core-js/pure/actual/array/prototype/at";
// An object pattern inside an array rest element receives a sliced Array (`_atMaybeArray`).
const arr = [1, 2, 3];
const [...{
  at = _atMaybeArray
}] = arr;
export { at };