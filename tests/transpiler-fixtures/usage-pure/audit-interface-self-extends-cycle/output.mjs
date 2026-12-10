import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// Transitive interface extends cycle `A extends B; B extends A`: visited-set propagation stops
// re-entry while resolving both own `x.a` (`_atMaybeArray`) and inherited `x.b` (`_includesMaybeString`).
// @ts-expect-error a cyclic type tsc refuses is the shape under test
interface A extends B {
  a: number[];
}
// @ts-expect-error a cyclic type tsc refuses is the shape under test
interface B extends A {
  b: string;
}
declare const x: A;
_atMaybeArray(_ref = x.a).call(_ref, 0);
// @ts-expect-error reading an inherited member across a cyclic interface
_includesMaybeString(_ref2 = x.b).call(_ref2, 'a');