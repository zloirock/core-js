// Nested proxy destructuring assignment with one polyfilled prop (`Array.from`) and one custom
// prop (`custom.x`): keeps the pattern and replaces the RHS with a mirrored literal whose
// `get custom()` getter reads `_globalThis.custom`.
let from, x;
({ Array: { from }, custom: { x } } = globalThis);
