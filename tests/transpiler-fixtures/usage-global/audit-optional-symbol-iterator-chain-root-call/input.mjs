// Optional `[Symbol.iterator]` on an effectful proxy chain-root call injects the iterator family
// alongside globalThis and self without spread masking.
let n = 0;
const seCall = (() => { n += 1; return globalThis; })()?.self[Symbol.iterator]();
export { seCall, n };
