// Harvested side effects inside sequence/key prefixes still compose their own polyfill rewrites.
let a3;
function nf() {
  return globalThis;
}
const { asyncIterator } = nf().self[(a3 = Object.values({ w: 2 }), 'Symbol')];
export const r4 = [typeof asyncIterator, a3.length];
let a4;
const { from } = globalThis.self[(a4 = Object.fromEntries([['z', 3]]), 'Array')];
export const r5 = [typeof from, a4.z];
let a5;
const { isInteger } = (a5 = Array.from('ab'), globalThis).Number;
export const r6 = [typeof isInteger, a5.length];
let a6;
const { for: symFor } = (a6 = Object.groupBy([1, 2], v => v % 2), globalThis).Symbol;
export const r7 = [typeof symFor];
