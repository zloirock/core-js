// A key read off the realm whose global core-js does not ship a constructor for (`Float16Array`, `BigInt`)
// keeps its default live (observable via `Array.from`, `queueMicrotask`, `Array.of`); a shipped global's
// default is dead (`Map`) unless this file writes the slot (`WeakSet`).
const { Float16Array: { from } = Array } = globalThis;
const { BigInt: { asUintN } = (queueMicrotask(run), shimBigInt) } = globalThis;
const { self: { Float16Array: { of } = Array } } = globalThis;
const { Map: { groupBy } = Object } = globalThis;
globalThis.WeakSet = maybeWeakSet;
const { WeakSet: { fromEntries } = Object } = globalThis;
export { from, asUintN, of, groupBy, fromEntries };
