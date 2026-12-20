// Preserve both static methods when splitting the assignment.
// The second constructor comes from the same captured realm.
let g;
try { g = globalThis; } catch {}
let values, groupBy;
({ Object: { values }, Map: { groupBy } } = g);
use(values, groupBy);
