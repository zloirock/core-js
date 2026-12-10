// Nested proxy destructuring assignment with two outer props and no rest spread: keeps the
// assignment pattern and replaces the RHS with a mirrored `{ Array: ..., Object: ... }` literal.
let from, fromEntries;
({Array: {from}, Object: {fromEntries}} = globalThis);
