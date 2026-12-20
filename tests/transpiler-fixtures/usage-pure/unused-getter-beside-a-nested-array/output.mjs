import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// An unrelated getter does not supply the array. Extract the literal
// without retaining the unused accessor.
const at = _atMaybeArray([1, 2]);
use(at);