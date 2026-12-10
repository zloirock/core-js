import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref, _ref2, _ref3;
// singleReturnBodyExpression allowlist: multiple ExpressionStatement prefixes are preserved
// before a single return, and each IIFE's return type drives its narrowed receiver dispatch
// (`_atMaybeArray`, `_includesMaybeArray`, and `_atMaybeString`).
const ax = _atMaybeArray(_ref = (() => {
  logA();
  logB();
  return [10, 20, 30];
})()).call(_ref, -1);
const fx = _includesMaybeArray(_ref2 = (() => {
  logA();
  logB();
  logC();
  return [1, 2, 3];
})()).call(_ref2, 2);
const tx = _atMaybeString(_ref3 = (() => {
  logA();
  logB();
  return 'abc';
})()).call(_ref3, 0);
export { ax, fx, tx };