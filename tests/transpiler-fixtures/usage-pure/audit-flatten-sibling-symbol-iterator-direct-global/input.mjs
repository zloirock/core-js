// Nested-proxy destructure with a `[Symbol.iterator]` sibling off direct `globalThis`:
// replaces the RHS with a single mirrored literal whose `[_Symbol$iterator]` getter delegates
// to `_getIteratorMethod(_globalThis)`.
const { Array: { from }, [Symbol.iterator]: iter } = globalThis;
console.log(from, iter);
