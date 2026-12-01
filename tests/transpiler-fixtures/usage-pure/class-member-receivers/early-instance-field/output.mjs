import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// The method runs while the inherited string is still visible.
class Base {
  items = 'xy';
}
class Derived extends Base {
  result = this.read();
  items = [37];
  read() {
    var _ref;
    return _atMaybeString(_ref = this.items).call(_ref, -1);
  }
}
export const result = new Derived().result;