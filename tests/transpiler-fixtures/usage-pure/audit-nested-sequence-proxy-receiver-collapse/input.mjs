// Nested sequence proxy receivers collapse recursively to `_self` across instance calls and
// `[Symbol.iterator]` while pushing tags into a shared `log` array in source evaluation order.
const log = [];
const memberDirect = (log.push('c'), (log.push('d'), globalThis.self)).Array.prototype.flat.call([1, [2]]);
const instanceAt = (log.push('e'), (log.push('f'), globalThis.self)).Array.prototype.at.call([1], 0);
const symbolIter = (log.push('a'), (log.push('b'), (log.push('g'), globalThis.self))).Array.prototype[Symbol.iterator];
const single = (log.push('h'), globalThis.self).Array.prototype.includes.call([1], 1);
export { memberDirect, instanceAt, symbolIter, single, log };
