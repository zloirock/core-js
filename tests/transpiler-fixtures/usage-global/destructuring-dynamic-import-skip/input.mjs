// Awaiting a dynamic import keeps the module namespace as the destructuring receiver. The load and await need
// Promise support.
const { from } = await import("./array-like.js");
