// A spread before an array-wrap slot makes every later element a possible slot value:
// reading `S.asyncIterator` and `S.toStringTag` injects both symbol entries (unmasked by spread).
let tail = globalThis.tail;
const [s0, { Symbol: S }] = [...tail, globalThis];
export const viaSymbolAlias = [1, 2][S.asyncIterator];
export const viaTag = [1, 2][S.toStringTag];
