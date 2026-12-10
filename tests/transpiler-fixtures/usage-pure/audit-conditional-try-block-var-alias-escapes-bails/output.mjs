import _globalThis from "@core-js/pure/actual/global-this";
import _Promise$allSettled from "@core-js/pure/actual/promise/all-settled";
// An infallible `try { var M = globalThis; } finally {}` proves `M` is always assigned before the
// call, so `M.Promise.allSettled([])` folds directly to `_Promise$allSettled([])`.
function f() {
  try {
    var M = _globalThis;
  } finally {}
  _Promise$allSettled([]);
}