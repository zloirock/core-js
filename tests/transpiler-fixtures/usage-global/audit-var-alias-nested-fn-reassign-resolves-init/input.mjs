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
