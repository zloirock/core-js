// Nested proxy destructuring assignment with multiple polyfilled statics in an unbraced `else` branch
// stays a single assignment expression over a synthetic mirror object inside the branch.
let from, fromEntries;
if (cond) noop();
else ({ Array: { from }, Object: { fromEntries } } = globalThis);
