import _atMaybeArray from "@core-js/pure/actual/array/prototype/at";
// A renamed property inside an array rest object pattern receives an Array method (`_atMaybeArray`).
const arr = [1, 2, 3, 4];
const [first, ...{
  at: restAt = _atMaybeArray
}] = arr;
export { first, restAt };