// Nested proxy destructuring assignment with multiple polyfilled statics in an unbraced `if` body
// stays a single assignment expression over a synthetic mirror object inside the guard.
let from, fromEntries;
if (cond) ({ Array: { from }, Object: { fromEntries } } = globalThis);
