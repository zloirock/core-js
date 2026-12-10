// A spread with no trailing static candidates enumerates nothing and injects no `es.weak-set.*`.
let tail = globalThis.tail;
const [, { WeakSet: WS }] = [...tail];
export const viaNoCandidates = new WS();
