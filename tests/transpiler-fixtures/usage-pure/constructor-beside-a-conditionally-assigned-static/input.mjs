// Keep Map.groupBy available beside Object.values. Unlike a declaration,
// this assignment still misses the static Object.values polyfill.
let g;
try { g = globalThis; } catch {}
let values, groupBy;
({ Object: { values }, Map: { groupBy } } = g);
use(values, groupBy);
