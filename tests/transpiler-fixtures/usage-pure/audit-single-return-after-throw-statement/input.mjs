// IIFE body conditionally throws before `return Array`: single-return inlining bails so the
// throw is preserved, guarding `Array.of` via a runtime identity check.
const out = (() => { if (cond) throw new Error('fail'); return Array; })().of(1);
export { out };
