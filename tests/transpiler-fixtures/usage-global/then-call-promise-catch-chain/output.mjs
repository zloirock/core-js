import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
// `Promise#catch()` returns a `Promise`, so direct chained `.at(0)` injects no array/string polyfill.
Promise.resolve().catch(fn).then(g);
Promise.resolve().catch(fn).at(0);