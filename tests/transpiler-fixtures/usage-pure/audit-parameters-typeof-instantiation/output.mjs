import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref;
// `Parameters<typeof pluck<string>>[0]` resolves to `string[]`: `arr.at(0)` narrows to
// `_atMaybeArray` and `arr[0].includes('a')` proves `<string>` propagated to the element type.
declare function pluck<T>(items: T[], key: T): T[];
type FirstArg = Parameters<typeof pluck<string>>[0];
declare const arr: FirstArg;
const head = _atMaybeArray(arr).call(arr, 0);
const has = _includesMaybeString(_ref = arr[0]).call(_ref, 'a');
export { head, has };