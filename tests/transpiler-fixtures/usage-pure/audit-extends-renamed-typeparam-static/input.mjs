// Inherited generic static method across a class chain with a renamed class type param
// (`class B<U> extends A<U>`): calling `B.head<string>()` resolves the method-level type arg
// `<string>` through the inherited signature, so `r[0].at(0)` narrows to `_atMaybeString`.
declare class A<T> {
  static head<X>(): X[];
}
declare class B<U> extends A<U> {}
const r = B.head<string>();
r[0].at(0);
