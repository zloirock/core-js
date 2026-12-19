import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// A generic function with a defaulted parameter binds `T` from the call argument `'hello'`,
// so `wrap('hello').at(0).includes('h')` narrows strictly to `es.array.at` and `es.string.includes`.
function wrap<T>(value: T = null as any): T[] {
  return [value];
}
wrap('hello').at(0).includes('h');