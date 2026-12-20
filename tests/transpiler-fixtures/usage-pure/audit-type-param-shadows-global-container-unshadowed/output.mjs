import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Control: an unshadowed `number[]` constraint narrows `.at(0)` to the array entry.
function unshadowed<T extends number[]>(x: T) {
  return _atMaybeArray(x).call(x, 0);
}