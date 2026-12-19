// A single write supplies the realm. Parentheses around the later read
// leave Object.values a static even when the target is computed.
let g;
try { g = globalThis; } catch {}
({ Object: { values: o[k] } } = (g));
