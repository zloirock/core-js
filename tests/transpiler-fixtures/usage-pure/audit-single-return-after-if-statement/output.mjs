import _Array$from from "@core-js/pure/actual/array/from";
var _ref;
// Distinct `Object` / `Array` returns do not prove one receiver: preserves the IIFE call and
// guards `Array.from` with a runtime identity check.
const tailFrom = (_ref = (() => {
  if (cond) return Object;
  return Array;
})(), _ref === Array ? _Array$from([1]) : _ref.from([1]));
export { tailFrom };