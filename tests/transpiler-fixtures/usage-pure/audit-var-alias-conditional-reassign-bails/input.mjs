// The conditional write can replace Promise. At the call, an identity check selects the pure allSettled or the
// replacement's own method.
function f(c, other) {
  var P = Promise;
  if (c) {
    P = other;
  }
  P.allSettled([]);
}
