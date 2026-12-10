// Reading `.name` off a destructured built-in constructor (`Promise`) injects `es.function.name`
// independently of any sibling static `.name` read.
let ctorName;
({ Promise: { name: ctorName } } = globalThis);
export const ctorResidualName = typeof ctorName;
