import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Negative: with no SE key and a quiet init the bodyless slot keeps its single statement, no memo.
const cond = true;
export const a5 = (() => {
  if (cond) var at = _atMaybeArray(Array.prototype);
  return typeof at;
})();
export const r = [a5];