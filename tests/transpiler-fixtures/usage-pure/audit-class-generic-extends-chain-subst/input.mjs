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
x.firstC().at(0).at(0).includes('a');
