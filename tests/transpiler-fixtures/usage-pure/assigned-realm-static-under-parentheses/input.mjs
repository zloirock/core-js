// A write in try may not run. Guard the selected constructor before
// choosing Object.values for the computed assignment target.
let g;
try { g = globalThis; } catch {}
({ Object: { values: o[k] } } = (g));
