import _Promise$resolve from "@core-js/pure/actual/promise/resolve";
// Bound `Promise.resolve(42)` preserves the Promise type through `p.then(cb)` so `.at(0)` stays raw.
const p = _Promise$resolve(42);
p.then(cb).at(0);