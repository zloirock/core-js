import _Array$from from "@core-js/pure/actual/array/from";
var _ref;
// IIFE body has a ForStatement that may early-return `Object` before the tail `return Array`:
// single-return inlining bails and guards the static call with a runtime identity check.
const out = (_ref = (() => {
  for (let i = 0; i < 1; i++) return Object;
  return Array;
})(), _ref === Array ? _Array$from([1]) : _ref.from([1]));
export { out };