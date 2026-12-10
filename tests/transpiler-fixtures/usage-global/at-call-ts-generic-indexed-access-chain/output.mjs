import "core-js/modules/es.string.at";
// Generic indexed access `T[number]` preserves the concrete `string` element type, so `.at(0)` emits only `es.string.at`.
type ArrayElement<T extends readonly unknown[]> = T[number];
function first<T extends readonly unknown[]>(arr: T): ArrayElement<T> {
  return arr[0];
}
first(['a', 'b', 'c']).at(0);