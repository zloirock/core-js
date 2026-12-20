import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// destructure `const { from } = Array` followed by a call must narrow the call's return
// to Array so the chained `.at(-1)` picks the array-specific instance polyfill. second
// destructure uses `.includes` (shared across array and string) to verify narrowing per call
const from = _Array$from;
const arr = from('hello');
const last = _atMaybeArray(arr).call(arr, -1);
const of2 = _Array$from;
const arr2 = of2([1, 2, 3]);
const has = _includesMaybeArray(arr2).call(arr2, 2);
export { last, has };