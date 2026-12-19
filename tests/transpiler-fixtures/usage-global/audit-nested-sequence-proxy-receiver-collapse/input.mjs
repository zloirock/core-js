// usage-global counterpart: detection resolves each polyfill through the nested-sequence
// proxy receiver while preserving source text and prefix order across consuming forms.
let trace = '';
const memberDirect = (trace += 'c', (trace += 'd', globalThis.self)).Array.prototype.flat.call([1, [2]]);
const instanceAt = (trace += 'c', (trace += 'd', globalThis.self)).Array.prototype.at.call([1], 0);
const symbolIter = (trace += 'a', (trace += 'b', (trace += 'c', globalThis.self))).Array.prototype[Symbol.iterator];
const single = (trace += 'd', globalThis.self).Array.prototype.includes.call([1], 1);
export { memberDirect, instanceAt, symbolIter, single, trace };
