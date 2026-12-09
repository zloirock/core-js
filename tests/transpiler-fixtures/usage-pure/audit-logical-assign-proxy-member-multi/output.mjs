import _globalThis from "@core-js/pure/actual/global-this";
// multiple proxy-global member logical-assigns in one file - each records its own slot
_globalThis.Symbol ||= {};
_globalThis.WeakMap ||= {};
export const refs = [Symbol, WeakMap];