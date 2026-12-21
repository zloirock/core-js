import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// The value query names the whole rest parameter. Its type is an array
// even when the explicitly chosen element type is string.
declare function collect<T>(...values: T[]): typeof values;
export const result = _atMaybeArray(_ref = collect<string>('x')).call(_ref, 0);