// Usage-global parity for proxy-root substitution under sealed, collapsed, aliased, and guarded
// forms; distinct methods/statics keep every row independently observable.
const alias = globalThis;
let assigned, kept, mid;
export const sealedRoot = (globalThis)?.window?.Array.prototype.includes.call([1], 1);
export const collapsedHops = (assigned = globalThis.self.window)?.Number.MAX_SAFE_INTEGER.toFixed(1);
export const collapsedStatic = (kept = globalThis.self.window)?.Map.length;
export const aliasCtorStatic = alias.self.Math.hypot(3, 4);
export const rawGuardMemo = globalThis.baz?.name.at(0);
export const rawMidHop = (mid = globalThis).baz?.name.find(Boolean);
