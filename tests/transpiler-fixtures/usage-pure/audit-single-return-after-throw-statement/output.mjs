import _Array$of from "@core-js/pure/actual/array/of";
var _ref;
// IIFE body conditionally throws before `return Array`: single-return inlining bails so the
// throw is preserved, guarding `Array.of` via a runtime identity check.
const out = (_ref = (() => {
  if (cond) throw new Error('fail');
  return Array;
})(), _ref === Array ? _Array$of(1) : _ref.of(1));
export { out };