// Loose-equality inverse default-ternary `_ref != null ? _ref : D` collapses both `null` and
// `undefined`. With `_ref: null`, the self-default recognizer yields non-nullish `number[]`,
// so `(arr || 'x').at(0)` narrows to `_atMaybeArray` instead of generic `_at`.
function fn(_ref: null) {
  var arr = _ref != null ? _ref : [1, 2, 3];
  return (arr || 'x').at(0);
}
export { fn };
