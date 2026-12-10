// Nested proxy destructuring assignment in an unbraced `while` loop body stays a single assignment
// expression over a synthetic mirror object.
let from;
while (cond) ({ Array: { from } } = globalThis);
console.log(from);
