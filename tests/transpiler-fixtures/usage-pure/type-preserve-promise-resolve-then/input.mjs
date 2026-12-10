// Bound `Promise.resolve(42)` preserves the Promise type through `p.then(cb)` so `.at(0)` stays raw.
const p = Promise.resolve(42);
p.then(cb).at(0);
