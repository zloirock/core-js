import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Conditional return type selects `string[]`, so `.at(0).includes(...)` emits only `es.array.at` and `es.string.includes`.
function toArray<T>(x: T): T extends string ? string[] : number[] {
  return [] as any;
}
toArray('hello').at(0).includes('a');