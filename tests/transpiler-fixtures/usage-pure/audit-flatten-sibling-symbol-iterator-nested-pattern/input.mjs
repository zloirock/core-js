// Nested-proxy destructure with `[Symbol.iterator]: { next }` off `obj = globalThis`:
// replaces the RHS with a single mirrored literal whose `[_Symbol$iterator]` getter delegates
// to `_getIteratorMethod(_globalThis)`, preserving the nested `{ next }` pattern.
const obj = globalThis;
const { Array: { from }, [Symbol.iterator]: { next } } = obj;
console.log(from, next);
