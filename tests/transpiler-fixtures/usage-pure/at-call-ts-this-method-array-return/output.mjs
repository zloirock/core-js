import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// The method returns another method's array result. Its caller selects the array at helper.
class Foo {
  getStr(): string[] {
    return [];
  }
  test() {
    return this.getStr();
  }
}
declare const f: Foo;
_atMaybeArray(_ref = f.test()).call(_ref, 0);