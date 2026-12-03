// The first call and the right-hand side read the original method.
// Only the call after the assignment sees the replacement.
export const before = Array.from([1]);
(Array.from as any) = decorate(Array.from);
export const after = Array.from([2]);
