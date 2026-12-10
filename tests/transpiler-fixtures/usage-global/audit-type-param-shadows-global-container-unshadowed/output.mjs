import "core-js/modules/es.array.at";
// Control: an unshadowed `number[]` constraint narrows `.at(0)` to the array entry.
function unshadowed<T extends number[]>(x: T) {
  return x.at(0);
}