// Inverse default-ternary `X !== void 0 ? X : D` (emitted by esbuild / swc / terser).
// With `_ref: undefined`, the self-default recognizer yields non-nullish `number[]`, so
// `(arr || 'x').at(0)` narrows to `_atMaybeArray` instead of generic `_at`.
function fn(_ref: undefined) {
  var arr = _ref !== void 0 ? _ref : [1, 2, 3];
  return (arr || 'x').at(0);
}
export { fn };
