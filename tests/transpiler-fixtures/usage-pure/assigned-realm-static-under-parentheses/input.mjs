// The write in try may not run. Keep the computed target and the native
// Object.values read rather than dispatching values as an instance method.
let g;
try { g = globalThis; } catch {}
({ Object: { values: o[k] } } = (g));
