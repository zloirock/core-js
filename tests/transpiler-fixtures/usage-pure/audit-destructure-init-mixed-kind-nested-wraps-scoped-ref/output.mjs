import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
(() => {
  var _ref2;
  return (() => {
    var _ref;
    if (Math.random() < 0) _atMaybeArray(_ref = [1]).call(_ref, 0);
    return 'inner';
  })(), _atMaybeArray(_ref2 = [2]).call(_ref2, 0);
})();
// Outer arrow expression body wraps a sequence expression whose left side contains an inner
// arrow with a bodyless `if (...)` statement and an instance polyfill needing a scoped `_ref`.
// The inner `var _ref` hoists into the inner arrow block while the `if` stays single-statement,
// and the outer arrow converts to a block with `var _ref2`.
const from = _Array$from;
console.log(from);