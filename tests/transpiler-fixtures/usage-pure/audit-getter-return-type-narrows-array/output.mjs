import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref, _ref2;
// A getter (`kind: 'get'`) yields its declared return type (`number[]`) even when the body
// returns an untyped call `load()`, so instance calls on `new C().rows` narrow to `_includesMaybeArray`
// and `_atMaybeArray`.
declare function load(): any;
class C {
  get rows(): number[] {
    return load();
  }
}
_includesMaybeArray(_ref = new C().rows).call(_ref, 1);
_atMaybeArray(_ref2 = new C().rows).call(_ref2, 0);