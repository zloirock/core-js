import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// Static generic method on `declare class` threads its explicit call-site type argument `<string>`
// into the return type `T[]`, narrowing `r[0].at(0)` to `_atMaybeString`.
declare class Box {
  static make<T>(): T[];
}
const r = Box.make<string>();
_atMaybeString(_ref = r[0]).call(_ref, 0);