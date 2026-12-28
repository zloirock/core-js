import "core-js/modules/es.object.to-string";
import "core-js/modules/es.error.cause";
import "core-js/modules/es.suppressed-error.constructor";
import "core-js/modules/es.disposable-stack.constructor";
import "core-js/modules/es.iterator.dispose";
// `DisposableStack#move()` returns a `DisposableStack`, so chained `.at(0)` injects no array/string polyfill.
new DisposableStack().move().at(0);