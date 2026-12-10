// A zero-argument `super.from(/* none */)` call containing only comment trivia emits no leading comma.
class A extends Array {
  static f() {
    return super.from(/* none */);
  }
}
export const inherited = A.f();
