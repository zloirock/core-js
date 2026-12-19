import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Merged interface declarations with mismatched type-parameter names (`Foo<T>` and `Foo<U>`):
// TypeScript rejects this with TS2428, yet the provider still remaps each sibling's type param
// so `f.b.at(0)` narrows to `_atMaybeArray`.
// @ts-expect-error merged declarations tsc refuses are the shape under test
interface Foo<T> {
  a: T;
}
// @ts-expect-error merged declarations tsc refuses are the shape under test
interface Foo<U> {
  b: U;
}
// @ts-expect-error a generic named without its type arguments is the shape under test
declare const f: Foo<string[]>;
_atMaybeArray(_ref = f.b).call(_ref, 0);