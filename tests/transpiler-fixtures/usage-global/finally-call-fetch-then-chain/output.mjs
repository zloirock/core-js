import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
// `fetch('/api').then(fn).finally(g)` returns a Promise, so `.at(0)` injects no `es.array.at` or `es.string.at`.
fetch('/api').then(fn).finally(g).at(0);