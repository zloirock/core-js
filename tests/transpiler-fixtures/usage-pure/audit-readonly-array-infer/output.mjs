import _sliceMaybeArray from "@core-js/pure/actual/array/instance/slice";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// `ElementOf<T> = T extends ReadonlyArray<infer U> ? U : never` extracts the element type `string`
// from `readonly string[]`, so `wrap(['a', 'b', 'c'])[0].at(0)` narrows to `_atMaybeString`
// (proving `U` resolved to `string`, not just the outer array wrapper).
type ElementOf<T> = T extends ReadonlyArray<infer U> ? U : never;
function wrap<T extends readonly string[]>(x: T): ElementOf<T>[] {
  // @ts-expect-error a return the annotation does not admit is the shape under test
  return _sliceMaybeArray(x).call(x);
}
_atMaybeString(_ref = wrap(['a', 'b', 'c'])[0]).call(_ref, 0);