// Usage-global parity for a static read off a container written through a wrapper slot: each read
// stays as written and injects its constructor bundle plus the named static (`Map.groupBy`,
// `Promise.withResolvers`, `Iterator.from`, `Symbol.for`); the pure twin locks the whole-constructor fallback.
const maps = { C: Map };
const mapsBox = { inner: maps };
if (globalThis.c) mapsBox.inner.C = null;
export const grouped = maps.C.groupBy([1, 2], x => x % 2);
const promises = { C: Promise };
const promisesBox = { inner: promises };
const promisesInner = promisesBox.inner;
if (globalThis.c) promisesInner.C = null;
export const resolvers = typeof promises.C.withResolvers;
const iterators = { C: Iterator };
const list = [iterators];
if (globalThis.c) list[0].C = null;
export const iterated = typeof iterators.C.from;
const symbols = { C: Symbol };
const symbolsBox = { inner: symbols };
export const registered = typeof symbols.C.for('k');
