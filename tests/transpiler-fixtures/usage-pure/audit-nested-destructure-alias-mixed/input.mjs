// Mixed nested destructure (`from`, `of`, native `isArray`, and outer `NaN`): keeps the full
// pattern and replaces the RHS with a mirrored object literal containing `_Array$from`,
// `_Array$of`, `_globalThis.Array.isArray`, and `_globalThis.NaN`.
const { Array: { from, of, isArray }, NaN: nan } = globalThis;
from([1]); of(1); isArray([1]); console.log(nan);
