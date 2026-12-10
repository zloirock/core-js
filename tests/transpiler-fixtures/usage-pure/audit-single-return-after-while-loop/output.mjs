import _Array$of from "@core-js/pure/actual/array/of";
var _ref;
// IIFE body has a WhileStatement that may early-return `Object` before `return Array`:
// single-return inlining bails and guards `Array.of` via a runtime identity check.
const out = (_ref = (() => {
  while (cond) {
    return Object;
  }
  return Array;
})(), _ref === Array ? _Array$of(2) : _ref.of(2));
export { out };