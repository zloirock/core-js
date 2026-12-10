// Nested sequence proxy receivers with trailing redundant hops harvest buried prefixes in source
// evaluation order: pushing distinct tags into a shared `log` array makes any reversal observable.
const log = [];
const oneHop = (log.push('c'), (log.push('d'), globalThis.self)).window.Array.prototype.flat.call([1, [2]]);
const twoHops = (log.push('e'), (log.push('f'), globalThis)).self.window.Array.prototype.at.call([1], 0);
const tripleSeq = (log.push('a'), (log.push('b'), (log.push('g'), globalThis.self))).window.Array.prototype.includes.call([1], 1);
export { oneHop, twoHops, tripleSeq, log };
