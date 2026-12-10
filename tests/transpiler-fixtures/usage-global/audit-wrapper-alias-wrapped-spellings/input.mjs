// Wrapped spellings of a wrapper alias each pull their own unmasked static
// (`es.object.from-entries`, `es.object.group-by`, `es.array.of`).
const [parenElement] = [([globalThis])];
export const [{ Object: { fromEntries: viaParenElement } }] = parenElement;
const [parenInit] = ([[globalThis]]);
export const [{ Object: { groupBy: viaParenInit } }] = parenInit;
let seq = 0;
const [seqInit] = (seq++, [[globalThis]]);
export const [{ Array: { of: viaSeqInit } }] = seqInit;
export const results = [viaParenElement([["k", 1]]), viaParenInit([2], x => x), viaSeqInit(3)];
