import "core-js/modules/es.symbol.async-iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.reject";
import "core-js/modules/es.promise.resolve";
// Plain `yield` in `async function*` injects async-generator runtime (`es.symbol.async-iterator`, `es.promise.*`) without `yield*` delegation iterators.
async function* f() {
  yield 1;
}