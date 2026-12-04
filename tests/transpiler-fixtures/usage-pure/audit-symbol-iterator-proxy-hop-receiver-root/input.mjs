// The iterator lookup uses the self ponyfill for a single self hop, including optional and parenthesized
// reads.
// A trailing window hop and the bare global use globalThis. An array keeps its own receiver.
const single = globalThis.self[Symbol.iterator];
const deep = globalThis.self.window[Symbol.iterator];
const optional = globalThis?.self[Symbol.iterator];
const getCall = [...globalThis.self[Symbol.iterator]()];
const parenWrapped = (globalThis.self)[Symbol.iterator];
const bare = globalThis[Symbol.iterator];
const real = [1][Symbol.iterator];
export { single, deep, optional, getCall, parenWrapped, bare, real };
