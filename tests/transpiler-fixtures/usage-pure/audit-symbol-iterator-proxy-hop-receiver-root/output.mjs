import _getIterator from "@core-js/pure/actual/get-iterator";
import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// The iterator lookup uses the self ponyfill for a single self hop, including optional and parenthesized
// reads.
// A trailing window hop and the bare global use globalThis. An array keeps its own receiver.
const single = _getIteratorMethod(_self);
const deep = _getIteratorMethod(_globalThis);
const optional = _getIteratorMethod(_self);
const getCall = [..._getIterator(_self)];
const parenWrapped = _getIteratorMethod(_self);
const bare = _getIteratorMethod(_globalThis);
const real = _getIteratorMethod([1]);
export { single, deep, optional, getCall, parenWrapped, bare, real };