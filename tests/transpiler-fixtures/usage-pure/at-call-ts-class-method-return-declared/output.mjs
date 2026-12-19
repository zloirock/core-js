import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Declared class instance reads method return annotation `: number[]` over an opaque body.
declare const raw: any;
class Foo {
  getItems(): number[] {
    return raw;
  }
}
declare const f: Foo;
_atMaybeArray(_ref = f.getItems()).call(_ref, -1);