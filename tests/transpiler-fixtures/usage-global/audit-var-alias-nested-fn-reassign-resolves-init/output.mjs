import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.all-settled";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Reassignment of `var P = Promise` inside nested `reset()` crosses a function boundary, so the
// domination walk stops there and usage-global keeps `Promise` live (`es.promise.all-settled`).
function f(other) {
  var P = Promise;
  function reset() {
    P = other;
  }
  reset();
  P.allSettled([]);
}