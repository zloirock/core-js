// Both Object.values and Map.groupBy need their modules when the
// same assignment extracts them from a conditionally assigned alias.
let g;
try { g = globalThis; } catch {}
let values, groupBy;
({ Object: { values }, Map: { groupBy } } = g);
use(values, groupBy);
