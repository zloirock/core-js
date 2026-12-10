// An infallible `try { var M = globalThis; } finally {}` proves `M` is always assigned before the
// call, so `M.Promise.allSettled([])` folds directly to `_Promise$allSettled([])`.
function f() {
  try { var M = globalThis; } finally {}
  M.Promise.allSettled([]);
}
