// IIFE body has a WhileStatement that may early-return `Object` before `return Array`:
// single-return inlining bails and guards `Array.of` via a runtime identity check.
const out = (() => { while (cond) { return Object; } return Array; })().of(2);
export { out };
