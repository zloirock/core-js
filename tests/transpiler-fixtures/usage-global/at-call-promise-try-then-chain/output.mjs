import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.try";
// `Promise.try(() => 1).then(f)` returns a Promise, so `.at(0)` does not emit `es.array.at` or `es.string.at`.
Promise.try(() => 1).then(f).at(0);