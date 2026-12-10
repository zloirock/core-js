// Usage-global parity for an alias of a selection over a reassigned constructor binding: each read
// stays as written and injects its constructor bundle plus the named static (`Iterator.from`,
// `Map.groupBy`, `Promise.withResolvers`, `URL.canParse`); the pure twin locks the whole-constructor fallback.
const iterated = [];
for (let X of [Iterator, Array]) {
  if (iterated.length) X = null;
  const held = X ?? Object;
  iterated.push(typeof held.from);
}
export { iterated };
let M = Map;
if (globalThis.c) M = null;
const maps = M || Object;
export const grouped = maps.groupBy([1, 2], x => x % 2);
let P = Promise;
if (globalThis.c) P = null;
const promises = globalThis.d ? Object : P;
export const resolvers = typeof promises.withResolvers;
let U = URL;
if (globalThis.c) U = null;
const urls = U;
export const parsable = urls.canParse('x:');
