import _Array$from from "@core-js/pure/actual/array/from";
var _ref, _ref2;
// Unrelated `var` / `let` / `const` declarations permit single-return resolution (`(..., _Array$from)`),
// whereas `function` and `class` declarations bail to a runtime identity guard (`_ref === Array ? ...`).
export const kinds = [((() => {
  var local = 1;
  return Array;
})(), _Array$from)([1]), ((() => {
  let local = 1;
  return Array;
})(), _Array$from)([2]), ((() => {
  const local = 1;
  return Array;
})(), _Array$from)([3]), (_ref = (() => {
  function local() {}
  return Array;
})(), _ref === Array ? _Array$from([4]) : _ref.from([4])), (_ref2 = (() => {
  class Local {}
  return Array;
})(), _ref2 === Array ? _Array$from([5]) : _ref2.from([5]))];