// Nested-proxy destructure with a sibling `[Symbol.iterator]: iter` computed key off an alias
// `obj = globalThis`: both emitters replace the RHS with a single mirrored literal whose
// `[_Symbol$iterator]` getter delegates to `_getIteratorMethod(_globalThis)`.
const obj = globalThis;
const { Array: { from }, [Symbol.iterator]: iter } = obj;
console.log(from, iter);
