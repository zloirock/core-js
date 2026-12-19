import _Promise$all from "@core-js/pure/actual/promise/all";
// Inline `Promise.all(p).then(cb)` preserves the Promise type so trailing `.at(0)` stays raw.
_Promise$all(p).then(cb).at(0);