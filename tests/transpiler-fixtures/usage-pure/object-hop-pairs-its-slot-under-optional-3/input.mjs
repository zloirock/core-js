// A computed key folding through its `const` binding (`boundKey = 'q'`) names another slot and
// leaves the `w` pairing intact, folding `[Symbol.iterator]` to `_getIteratorMethod(_globalThis)`.
const other = {};
const boundKey = 'q';
const { w: { [Symbol.iterator]: viaBoundKey } } = { w: globalThis, [boundKey]: other };
export default [viaBoundKey];
