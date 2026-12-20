// Deep proxy navigations under `globalThis.self` or `globalThis.window.self` collapse the realm
// hops directly onto `_self` (or `_Symbol$iterator` for a claimed static leaf), preserving only
// trailing non-realm optionals like `_self.Array?.prototype`.
export const probeLeafRead = globalThis.self.window?.WeakRef;
export const probeLeafClaim = globalThis.self.window?.Symbol?.iterator;
export const probeLeafTail = globalThis.self.window?.Array?.prototype;
export const plainDeepNav = globalThis.self.window.customKey;
export const firstHopProbe = globalThis.window.self.window?.BigInt;
