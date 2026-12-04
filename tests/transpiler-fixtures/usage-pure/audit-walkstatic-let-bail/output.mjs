import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// The unwritten alias of Array supplies from. Its returned array selects the array helpers for findLast, at
// and includes.
let A = Array;
const from = _Array$from;
const arr = from('hi');
_findLastMaybeArray(arr).call(arr, c => c);
_atMaybeArray(arr).call(arr, -1);
_includesMaybeArray(arr).call(arr, 'h');