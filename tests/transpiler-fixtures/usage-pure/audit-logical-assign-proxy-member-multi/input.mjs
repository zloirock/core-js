// multiple proxy-global member logical-assigns in one file - each records its own slot
globalThis.Symbol ||= {};
globalThis.WeakMap ||= {};
export const refs = [Symbol, WeakMap];
