// In usage-global the selections stay as written: the right of a left that always yields injects nothing -
// one this build serves, a global core-js extends in place (`Array`), a bare global name nothing writes -
// while an unserved realm property (`self.fetch`), unknown left, or written global (`Symbol`) keeps its right live.
export const weak = globalThis.WeakMap || Map;
export const realm = globalThis || {};
export const made = new (Promise ?? WeakSet)(resolve => resolve());
export const unbacked = Array || Iterator;
export const fetcher = self.fetch || Object.groupBy;
export const patched = Symbol || (Symbol = shimSymbol);
export const maybe = pick() || Set;
export const absent = globalThis.WeakRef || DisposableStack;
