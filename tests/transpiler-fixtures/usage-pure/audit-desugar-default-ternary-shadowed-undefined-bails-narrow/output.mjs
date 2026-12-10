import _at from "@core-js/pure/actual/instance/at";
// Shadowing `undefined` via a local parameter disables the bare-`undefined` self-default
// recognizer even when `_ref: undefined`: generic ternary folding retains `mayBeNullish`,
// so `(arr || 'x').at(0)` falls back to generic `_at` (contrasting with the unshadowed twin).
function fn(_ref: undefined, undefined: any) {
  var _ref2;
  var arr = _ref === undefined ? [1, 2, 3] : _ref;
  return _at(_ref2 = arr || 'x').call(_ref2, 0);
}
export { fn };