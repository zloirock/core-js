import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.own-keys";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/esnext.promise.all-keyed";
// `Promise.allKeyed()` returns a `Promise`, so direct chained `.at(0)` injects no array/string polyfill.
Promise.allKeyed(obj).then(fn);
Promise.allKeyed(obj).at(0);