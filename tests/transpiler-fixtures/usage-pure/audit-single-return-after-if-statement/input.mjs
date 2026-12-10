// Distinct `Object` / `Array` returns do not prove one receiver: preserves the IIFE call and
// guards `Array.from` with a runtime identity check.
const tailFrom = (() => { if (cond) return Object; return Array; })().from([1]);
export { tailFrom };
