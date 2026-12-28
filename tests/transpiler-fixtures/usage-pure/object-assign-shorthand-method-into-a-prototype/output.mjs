import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _Object$assign from "@core-js/pure/actual/object/assign";
// The build must complete: `Object.assign` installs a shorthand method on a prototype. It is a write
// of that slot like a function-valued property: the unrelated array field keeps its array `includes`.
class Base {}
_Object$assign(Base.prototype, {
  includes(x) {
    return false;
  }
});
class C {
  list = [1, 2, 3];
  has() {
    var _ref;
    return _includesMaybeArray(_ref = this.list).call(_ref, 1);
  }
}
new C().has();