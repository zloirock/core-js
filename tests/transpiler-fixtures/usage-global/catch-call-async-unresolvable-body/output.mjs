import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
// An async function returns a Promise even with an unresolvable body: `.catch(...)` stays Promise,
// so chaining `.at(0)` injects no `es.array.at` or `es.string.at`.
async function fetchData() {
  return unknownFunction();
}
fetchData().catch(console.error).at(0);