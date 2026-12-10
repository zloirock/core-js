// Nested proxy destructuring assignment with a side-effecting sequence receiver and two outer
// props: keeps the assignment pattern and replaces the RHS with `(sideEffect(), { Array: ...,
// Object: ... })` so `sideEffect()` still runs once before destructuring.
let from, fromEntries;
({ Array: { from }, Object: { fromEntries } } = (sideEffect(), globalThis));
