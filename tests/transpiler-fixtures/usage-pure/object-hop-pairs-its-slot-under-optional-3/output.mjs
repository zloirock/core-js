import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _globalThis from "@core-js/pure/actual/global-this";
// A computed key folding through its `const` binding (`boundKey = 'q'`) names another slot and
// leaves the `w` pairing intact, folding `[Symbol.iterator]` to `_getIteratorMethod(_globalThis)`.
const other = {};
const boundKey = 'q';
const viaBoundKey = _getIteratorMethod(_globalThis);
export default [viaBoundKey];