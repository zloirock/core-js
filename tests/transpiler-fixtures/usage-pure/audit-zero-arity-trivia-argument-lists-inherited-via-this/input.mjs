// A zero-argument `this.of(/* none */)` call in a static method containing only comment trivia emits no leading comma.
class A extends Array {
  static g() {
    return this.of(/* none */);
  }
}
export const inheritedViaThis = A.g();
