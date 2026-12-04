import _Promise$allSettled from "@core-js/pure/actual/promise/all-settled";
import _Promise from "@core-js/pure/actual/promise/constructor";
// The conditional write can replace Promise. At the call, an identity check selects the pure allSettled or the
// replacement's own method.
function f(c, other) {
  var P = _Promise;
  if (c) {
    P = other;
  }
  (P === _Promise ? _Promise$allSettled : P.allSettled.bind(P))([]);
}