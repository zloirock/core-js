import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
// Mixed nested destructure (`from`, `of`, native `isArray`, and outer `NaN`): keeps the full
// pattern and replaces the RHS with a mirrored object literal containing `_Array$from`,
// `_Array$of`, `_globalThis.Array.isArray`, and `_globalThis.NaN`.
const {
  Array: {
    from,
    of,
    isArray
  },
  NaN: nan
} = {
  Array: {
    from: _Array$from,
    of: _Array$of,
    isArray: _globalThis.Array.isArray
  },
  NaN: _globalThis.NaN
};
from([1]);
of(1);
isArray([1]);
console.log(nan);