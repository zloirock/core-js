import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.string.iterator";
// `Array.fromAsync(x).catch(fn)` returns a Promise, so chaining `.at(0)` injects no `es.array.at` or `es.string.at`.
Array.fromAsync(x).catch(fn).at(0);