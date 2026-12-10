import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _Set from "@core-js/pure/actual/set/constructor";
// Private class field `#Set` is parsed as `PrivateName` in Babel 7/8 and `PrivateIdentifier`
// in oxc/ESTree: neither shadows the global `Set` constructor in `new Set(...)`.
class C {
  #Set = new _Set([1, 2, 3]);
  upper() {
    var _ref;
    const target = this.#Set;
    return _atMaybeArray(_ref = _Array$from(target)).call(_ref, 0);
  }
}
new C();