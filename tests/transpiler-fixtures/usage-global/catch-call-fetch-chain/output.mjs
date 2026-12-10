import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
// `fetch('/api').catch(fn).then(g)` returns a Promise, so chaining `.at(0)` injects no `es.array.at` or `es.string.at`.
fetch('/api').catch(fn).then(g).at(0);