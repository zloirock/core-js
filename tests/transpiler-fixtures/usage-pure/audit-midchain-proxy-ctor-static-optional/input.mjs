// Optional chaining on a proxy-global constructor consumed mid-chain by a plain property and
// an instance method (`globalThis.Map?.list.at(0)` / `g.Set?.foo.flat()`): the constructor
// polyfill is always defined, so Babel and unplugin both collapse the dead `?.` to `_Map.list`
// and `_Set.foo`.
let g = globalThis;
export const a = globalThis.Map?.list.at(0);
export const b = g.Set?.foo.flat();
