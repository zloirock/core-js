import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Conditional return type `number extends T` selects `string[]`, so `.at(0).includes(...)` emits only `es.array.at` and `es.string.includes`.
function test<T>(x: T): number extends T ? string[] : number[] {
  return [] as any;
}
test(0 as number).at(0).includes('a');