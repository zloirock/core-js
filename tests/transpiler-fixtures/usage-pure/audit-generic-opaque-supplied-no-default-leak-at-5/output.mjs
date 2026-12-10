import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Omitting the type argument on `interface Box<T = number[]>` applies the generic parameter's
// default `number[]`, so `defaultedBox.v.at(0)` narrows to `_atMaybeArray`.
interface Box<T = number[]> {
  v: T;
}
declare const defaultedBox: Box;
_atMaybeArray(_ref = defaultedBox.v).call(_ref, 0);