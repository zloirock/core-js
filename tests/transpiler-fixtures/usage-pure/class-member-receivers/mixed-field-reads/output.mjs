import _at from "@core-js/pure/actual/instance/at";
// Both the inherited string and the installed array reach the same method body.
class Base {
  static items = 'xy';
}
class Derived extends Base {
  static result = this.read();
  static items = [37];
  static read() {
    var _ref;
    return _at(_ref = this.items).call(_ref, -1);
  }
}
export const result = [Derived.result, Derived.read()];