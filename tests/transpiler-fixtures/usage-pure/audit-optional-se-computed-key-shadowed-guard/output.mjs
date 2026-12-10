import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
// An SE-prefixed computed key folding to a name shadowed by an own static keeps its optional
// guard (`this[effects++, 'from']`), runs `effects++` once, and polyfills the trailing `.flat().at(0)`
// identically across Babel and unplugin.
let effects = 0;
class C extends Array {
  static from(x) {
    return [9, ...x];
  }
  static make() {
    var _ref, _ref2, _ref3;
    return null == (_ref = this[effects++, 'from']) ? void 0 : _atMaybeArray(_ref2 = _flatMaybeArray(_ref3 = _ref.call(this, [1, 2])).call(_ref3)).call(_ref2, 0);
  }
}
export const r = [C.make(), effects];