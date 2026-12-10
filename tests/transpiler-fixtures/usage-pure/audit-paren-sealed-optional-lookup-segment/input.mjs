// A paren-sealed lookup `(recv.m?.()?.n)(args)` closes its optional chain ahead of `.call`,
// whereas unsealed `recv.m?.()?.n(args)` and `sealedInnerCall` keep `.call` inside the guard.
// Babel 7, Babel 8, and unplugin all emit the same two-memo output without a sidecar.
const getArr = () => [1, [2]];
export const sealedLookup = (getArr().flat?.()?.flatMap)(x => x);
export const sealedLookupTyped = (getArr().at?.(0)?.toFixed)(2);
export const unsealedTwin = getArr().flat?.()?.flatMap(x => x);
export const sealedInnerCall = (getArr().flat?.())?.flatMap(x => x);
