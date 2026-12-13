import "core-js/modules/es.string.at";
// Explicit resolvable type argument `<string>` overrides the `= number[]` default
// and narrows `.at(0)` to `es.string.at` without `es.array.at`.
function makeExplicit<T = number[]>(): T {
  return '' as any;
}
makeExplicit<string>().at(0);