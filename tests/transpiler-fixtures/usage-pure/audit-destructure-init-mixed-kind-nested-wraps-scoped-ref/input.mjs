// Outer arrow expression body wraps a sequence expression whose left side contains an inner
// arrow with a bodyless `if (...)` statement and an instance polyfill needing a scoped `_ref`.
// The inner `var _ref` hoists into the inner arrow block while the `if` stays single-statement,
// and the outer arrow converts to a block with `var _ref2`.
const { from } = ((() => (
  ((() => { if (Math.random() < 0) [1].at(0); return 'inner'; })(), [2].at(0))
))(), Array);
console.log(from);
