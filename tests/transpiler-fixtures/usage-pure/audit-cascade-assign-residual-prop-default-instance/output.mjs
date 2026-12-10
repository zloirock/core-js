import _Array$from from "@core-js/pure/actual/array/from";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _globalThis from "@core-js/pure/actual/global-this";
var _ref;
// Nested proxy destructuring assignment with a residual sibling whose default holds an instance call:
// the assignment binds `from` through the synthetic mirror object while `[7].includes(8)` still rewrites to `_includesMaybeArray`.
let from, other;
({
  Array: {
    from
  },
  other = _includesMaybeArray(_ref = [7]).call(_ref, 8)
} = {
  Array: {
    from: _Array$from
  },
  get other() {
    return _globalThis.other;
  }
});
from([9]);
other;