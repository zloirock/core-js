import "core-js/modules/es.object.to-string";
import "core-js/modules/es.error.cause";
import "core-js/modules/es.suppressed-error.constructor";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.async-disposable-stack.constructor";
import "core-js/modules/es.async-iterator.async-dispose";
import "core-js/modules/es.iterator.dispose";
// `AsyncDisposableStack#move()` returns an `AsyncDisposableStack`, so chained `.at(0)` injects no array/string polyfill.
new AsyncDisposableStack().move().at(0);