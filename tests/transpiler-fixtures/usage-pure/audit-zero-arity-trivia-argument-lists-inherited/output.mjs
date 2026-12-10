import _Array$from from "@core-js/pure/actual/array/from";
// A zero-argument `super.from(/* none */)` call containing only comment trivia emits no leading comma.
class A extends Array {
  static f() {
    return _Array$from.call(this) /* none */;
  }
}
export const inherited = A.f();