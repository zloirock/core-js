import _Array$of from "@core-js/pure/actual/array/of";
import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
var _ref, _ref2;
// Historical compose-overlap shapes: a non-poly call hop between optional and polyfill (`r1`),
// `?.` inside a computed string key (`r2`), and an optional read on a static `super.of?.name` in a static method.
export const r1 = a == null ? void 0 : _at(_ref = a.b.c()).call(_ref, 0);
export const r2 = obj == null ? void 0 : (_includes(_ref2 = obj['a?.b']) || 0).call(_ref2, z);
class C extends Array {
  static m() {
    return null == _Array$of ? void 0 : _nameMaybeFunction(_Array$of);
  }
}
export const c = C.m();