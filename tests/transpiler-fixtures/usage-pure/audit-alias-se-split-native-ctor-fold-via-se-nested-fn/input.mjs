// A sequence write inside a nested function is not unconditional in the binding scope,
// so the read keeps the runtime constructor guard even after calling `assign()`.
let A4;
function assign() { (0, ({ Array: A4 } = globalThis)); }
assign();
export const viaSeNestedFn = A4.from([7]);
