// A constructor read through the optional window hop loads Map. Parentheses keep the guarded member as the new
// callee.
const q = () => globalThis;
export const viaGuardedCtor = new (q()?.window?.Map)([[1, 2]]);
