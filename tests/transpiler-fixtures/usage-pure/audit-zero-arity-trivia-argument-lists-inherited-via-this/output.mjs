import _Array$of from "@core-js/pure/actual/array/of";
// A zero-argument `this.of(/* none */)` call in a static method containing only comment trivia emits no leading comma.
class A extends Array {
  static g() {
    return _Array$of.call(this) /* none */;
  }
}
export const inheritedViaThis = A.g();