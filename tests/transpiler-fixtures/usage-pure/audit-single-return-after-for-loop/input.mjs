// IIFE body has a ForStatement that may early-return `Object` before the tail `return Array`:
// single-return inlining bails and guards the static call with a runtime identity check.
const out = (() => { for (let i = 0; i < 1; i++) return Object; return Array; })().from([1]);
export { out };
