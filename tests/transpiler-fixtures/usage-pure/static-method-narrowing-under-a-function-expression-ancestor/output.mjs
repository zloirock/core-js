import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// A function expression as the ancestor is read like a function declaration: its body runs no
// code that reaches the static method, so the visible caller still narrows the key to `at`.
const Base = function () {
  this.ready = true;
};
class C extends Base {
  static last(fromEnd) {
    var _ref;
    return _atMaybeArray(_ref = [1, 2]).call(_ref, -1);
  }
}
new C();
export const last = C.last(true);