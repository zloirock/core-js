// usage-global counterpart: detection resolves each polyfill through the nested-sequence
// receiver with trailing redundant hops while preserving source text and prefix order.
let trace = '';
const oneHop = (trace += 'c', (trace += 'd', globalThis.self)).window.Array.prototype.flat.call([1, [2]]);
const twoHops = (trace += 'c', (trace += 'd', globalThis)).self.window.Array.prototype.at.call([1], 0);
const tripleSeq = (trace += 'a', (trace += 'b', (trace += 'c', globalThis.self))).window.Array.prototype.includes.call([1], 1);
export { oneHop, twoHops, tripleSeq, trace };
