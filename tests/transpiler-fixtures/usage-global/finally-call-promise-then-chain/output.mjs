import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
// `Promise.resolve().then(f).finally(g)` returns a Promise, so `.at(0)` injects no `es.array.at` or `es.string.at`.
Promise.resolve().then(f).finally(g).at(0);