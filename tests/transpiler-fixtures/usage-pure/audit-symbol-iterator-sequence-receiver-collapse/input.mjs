// Each sequence runs its increment once before the iterator lookup. The single self hop uses self,
// the chain ending in window uses globalThis, and the final iterator call uses self.
let n = 0;
const single = (n += 1, globalThis.self)[Symbol.iterator];
const deep = (n += 10, globalThis.self.window)[Symbol.iterator];
const call = [...(n += 100, globalThis.self)[Symbol.iterator]()];
export { single, deep, call, n };
