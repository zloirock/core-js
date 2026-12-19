// The IIFE peel must bail when the callee is `async`: `(async () => arr)()` returns a Promise,
// not `arr`, so `p.at(0)` must stay untouched rather than narrowing to `_atMaybeArray`.
const arr = [1, 2, 3];
const p = (async () => arr)();
p.at(0);
