// A `var Set` inside a TypeScript `namespace` block is scoped to the namespace's IIFE,
// so it does not shadow the global `new Set()` outside the namespace.
namespace N { var Set: any }
new Set();
