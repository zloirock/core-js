// A nested sequence proxy receiver with trailing redundant hops drops both the
// in-sequence `.self` and trailing `.window`, harvesting buried prefixes in exact source
// evaluation order. String concatenation distinguishes any permutation of prefix effects.
let trace = '';
const oneHop = (trace += 'c', (trace += 'd', globalThis.self)).window.Array.prototype.flat.call([1, [2]]);
const twoHops = (trace += 'e', (trace += 'f', globalThis)).self.window.Array.prototype.at.call([1], 0);
const tripleSeq = (trace += 'a', (trace += 'b', (trace += 'g', globalThis.self))).window.Array.prototype.includes.call([1], 1);
export { oneHop, twoHops, tripleSeq, trace };
