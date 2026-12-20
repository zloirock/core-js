import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// A defaulted parameter property declares the same array field in both parsers.
class C {
  constructor(public items: number[] = []) {}
  read() {
    var _ref;
    return _atMaybeArray(_ref = this.items).call(_ref, 0);
  }
}
new C().read();