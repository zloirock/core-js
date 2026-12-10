import _Promise$reject from "@core-js/pure/actual/promise/reject";
// Chained `Promise.reject(err).catch(cb)` preserves the Promise type so `.at(0)` stays raw.
_Promise$reject(err).catch(cb).at(0);