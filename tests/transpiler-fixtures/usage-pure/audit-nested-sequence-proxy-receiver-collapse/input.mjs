// A proxy-global receiver wrapped in nested sequences collapses to the root and harvests
// dropped prefixes in exact source evaluation order across consuming forms and nesting
// depths. String concatenation distinguishes any permutation of prefix effects.
let trace = '';
const memberDirect = (trace += 'c', (trace += 'd', globalThis.self)).Array.prototype.flat.call([1, [2]]);
const instanceAt = (trace += 'e', (trace += 'f', globalThis.self)).Array.prototype.at.call([1], 0);
const symbolIter = (trace += 'a', (trace += 'b', (trace += 'g', globalThis.self))).Array.prototype[Symbol.iterator];
const single = (trace += 'h', globalThis.self).Array.prototype.includes.call([1], 1);
export { memberDirect, instanceAt, symbolIter, single, trace };
