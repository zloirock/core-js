// Some transpilers emit the destructure-default ternary against bare `undefined` rather than
// `void 0`. When `_ref` is typed `undefined`, the self-default recognizer strips nullishness
// and yields non-nullish `number[]`, so `(arr || 'x').at(0)` narrows to `_atMaybeArray`
// (generic ternary union folding would keep `mayBeNullish` and fall back to generic `_at`).
function fn(_ref: undefined) {
  var arr = _ref === undefined ? [1, 2, 3] : _ref;
  return (arr || 'x').at(0);
}
export { fn };
