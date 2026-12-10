// Alias-chain narrowing (`const from = Array.from` -> Array) combines with inner-chain detection:
// `arr?.slice?.(0)?.includes('x')` narrows both hops to Array (`_sliceMaybeArray` and `_includesMaybeArray`).
const from = Array.from;
const arr = from('xy');
const out = arr?.slice?.(0)?.includes('x');
export { out };
