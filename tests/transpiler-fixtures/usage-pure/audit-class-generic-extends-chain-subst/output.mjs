import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2, _ref3;
// chain of generic classes with extends-substitution: `A<T> extends B<T>`,
// `B<U> extends C<U[]>`, `C<V>.firstC(): V[]`. for `const x: A<string>`, type parameters
// propagate through every step so `firstC()` is `string[][]`, `.at(0)` is `string[]`, and
// `.at(0).includes('a')` picks `string/instance/includes` (losing either substitution widens)
class C<V> {
  firstC(): V[] {
    return [];
  }
}
class B<U> extends C<U[]> {}
class A<T> extends B<T> {}
declare const x: A<string>;
_includesMaybeString(_ref = _atMaybeArray(_ref2 = _atMaybeArray(_ref3 = x.firstC()).call(_ref3, 0)).call(_ref2, 0)).call(_ref, 'a');