import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Reversing the fields makes the method observe the array on the constructor.
class Base {
  static items = 'xy';
}
class Derived extends Base {
  static items = [37];
  static result = this.read();
  static read() {
    var _ref;
    return _atMaybeArray(_ref = this.items).call(_ref, -1);
  }
}
export const result = Derived.result;