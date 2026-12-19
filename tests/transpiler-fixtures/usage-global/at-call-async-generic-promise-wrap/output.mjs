import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
// An `async` function wraps its return type in `Promise`, so `wrap('hello').at(0)` injects no
// `es.string.at` or `es.array.at` alongside the async Promise modules.
// @ts-expect-error an async function whose annotation omits the Promise is the shape under test
async function wrap<T>(x: T): T {
  return x;
}
wrap('hello').at(0);