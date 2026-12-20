// Comma-sequence descent serves every consumer (`extends`, member root, computed key, fallback,
// parameter default, IIFE callee) with a disjoint global/method on every line.
export class Sub extends (a(), globalThis).WeakSet {}
export const chained = (b(), globalThis).Array.of(1, 2);
const { [(c(), 'from')]: made } = Array;
export const viaKey = made([3]);
export function branch(cond) {
  const { flat } = cond ? (d(), Array.prototype) : Iterator.prototype;
  return flat;
}
export function defaulted({ at } = (e(), Array.prototype)) {
  return at;
}
export const viaIife = ((0, () => Promise))().allSettled([]);
