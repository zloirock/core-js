// Usage-global parity for a static read through a selection where one arm lacks the slot: each read
// stays as written and injects its constructor bundle plus the named static (`Map.groupBy`, `Promise.withResolvers`,
// `Iterator.from`, `URL.canParse`, `Symbol.for`); the pure twin locks the whole-constructor fallback.
const spare = {};
const maps = { C: Map };
const viaMaps = globalThis.c ? spare : maps;
export const grouped = viaMaps.C.groupBy([1, 2], x => x % 2);
const promises = { C: Promise };
export const resolvers = typeof (globalThis.c ? {} : promises).C.withResolvers;
const holes = [];
const iterators = [Iterator];
const viaIterators = globalThis.c ? holes : iterators;
export const iterated = typeof viaIterators[0].from;
class Plain {}
const urls = { C: URL };
const viaUrls = globalThis.c ? Plain : urls;
export const parsable = viaUrls.C.canParse('x:');
const symbols = { C: Symbol };
export const registered = typeof symbols.C.for('k');
