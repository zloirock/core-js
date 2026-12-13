import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Class method return annotation `: number[]` narrows an opaque body.
declare const raw: any;
class Foo {
  getItems(): number[] {
    return raw;
  }
}
const f = new Foo();
_atMaybeArray(_ref = f.getItems()).call(_ref, -1);