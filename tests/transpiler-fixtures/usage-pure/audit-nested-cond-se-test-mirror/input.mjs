// Both conditional branches (`globalThis : self`) resolve to equivalent realm globals, so the
// ternary collapses into a sequence preserving the effectful test `(log.push(1), c, { Array: {
// from: _Array$from } })` without repeating the branch choice.
let log = [];
let c = true;
const { Array: { from } } = (log.push(1), c) ? globalThis : self;
from([1]);
