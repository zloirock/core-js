// Usage-global parity for a static read through an alias of a written member path: each read stays
// as written and injects its constructor bundle plus the named static (`Map.groupBy`, `Promise.withResolvers`,
// `Iterator.from`, `Symbol.for`); the pure twin locks the whole-constructor fallback.
const maps = { inner: { C: Map } };
const mapsInner = maps.inner;
if (globalThis.c) maps.inner.C = null;
export const grouped = mapsInner.C.groupBy([1, 2], x => x % 2);
const promises = { inner: { C: Promise } };
const { inner: promisesInner } = promises;
if (globalThis.c) promises.inner.C = null;
export const resolvers = typeof promisesInner.C.withResolvers;
const iterators = { a: { b: { C: Iterator } } };
const deep = iterators.a.b;
const other = iterators.a.b;
if (globalThis.c) other.C = null;
export const iterated = typeof deep.C.from;
const symbols = { inner: { C: Symbol } };
const symbolsInner = symbols.inner;
export const registered = typeof symbolsInner.C.for('k');
