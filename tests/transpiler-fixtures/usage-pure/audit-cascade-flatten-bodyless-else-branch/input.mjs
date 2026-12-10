// Nested proxy destructuring assignment in an unbraced `else` branch stays a single assignment
// expression over a synthetic mirror object.
let from;
if (cond) skip(); else ({ Array: { from } } = globalThis);
console.log(from);
