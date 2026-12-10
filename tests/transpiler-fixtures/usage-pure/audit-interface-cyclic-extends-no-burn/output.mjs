import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// Cyclic interface extends `A extends B; B extends A`: cycle detection terminates revisit
// cleanly while resolving both own `a.foo` (`_atMaybeArray`) and inherited `a.bar` (`_includesMaybeString`).
// @ts-expect-error a cyclic type tsc refuses is the shape under test
interface A extends B {
  foo: number[];
}
// @ts-expect-error a cyclic type tsc refuses is the shape under test
interface B extends A {
  bar: string;
}
declare const a: A;
_atMaybeArray(_ref = a.foo).call(_ref, 0);
// @ts-expect-error reading an inherited member across a cyclic interface
_includesMaybeString(_ref2 = a.bar).call(_ref2, 'x');