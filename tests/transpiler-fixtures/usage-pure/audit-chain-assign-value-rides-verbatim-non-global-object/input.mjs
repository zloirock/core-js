// Negative: `globalThis.Math` is not a global realm object, so `(q = globalThis.Math).Map`
// keeps its `.Map` read intact instead of collapsing to the `Map` constructor entry.
let q;
export const nonGlobalObject = (q = globalThis.Math).Map.name;
