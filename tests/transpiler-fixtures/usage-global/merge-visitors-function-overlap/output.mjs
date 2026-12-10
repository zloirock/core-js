import "core-js/modules/es.symbol.async-iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.reject";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.string.includes";
// Async generator syntax (`async function*`) injects async-iterator/Promise syntax modules
// alongside typed `item.includes('x')` without `for await` masking the Function visitor.
async function* gen(items: string[]) {
  yield items[0].includes('x');
}