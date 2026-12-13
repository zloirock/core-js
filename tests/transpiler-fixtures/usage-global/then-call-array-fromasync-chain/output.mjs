import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.string.iterator";
// `Array.fromAsync()` returns a `Promise`, so direct chained `.at(0)` injects no array/string polyfill.
Array.fromAsync(iter).then(fn);
Array.fromAsync(iter).at(0);