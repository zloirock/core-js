import "core-js/modules/es.symbol.async-dispose";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.async-iterator.async-dispose";
// Explicit computed-key call `r[Symbol.asyncDispose]()` injects `es.symbol.async-dispose`
// independently of `await using` syntax scaffolding.
async function main(r) {
  await r[Symbol.asyncDispose]();
}