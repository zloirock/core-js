import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Class field type annotation `: number[]` narrows an opaque initializer.
declare const raw: any;
class Foo {
  items: number[] = raw;
}
const f = new Foo();
_atMaybeArray(_ref = f.items).call(_ref, -1);