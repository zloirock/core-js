// Nested proxy destructuring assignment with a residual sibling whose default holds an instance call:
// the assignment binds `from` through the synthetic mirror object while `[7].includes(8)` still rewrites to `_includesMaybeArray`.
let from, other;
({ Array: { from }, other = [7].includes(8) } = globalThis);
from([9]);
other;
