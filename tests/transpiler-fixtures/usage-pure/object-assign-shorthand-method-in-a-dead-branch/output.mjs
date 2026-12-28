import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _concatMaybeArray from "@core-js/pure/actual/array/instance/concat";
import _sliceMaybeArray from "@core-js/pure/actual/array/instance/slice";
import _includes from "@core-js/pure/actual/instance/includes";
import _Object$assign from "@core-js/pure/actual/object/assign";
// The build must complete: `Object.assign` installs a shorthand method over an array method. In a
// branch the build never takes the write changes nothing: `slice` and `at` stay the array ones. A live
// write of the same shape replaces `concat` and leaves the type of its result open, so `includes`
// takes the generic helper.
class C {
  list = [1, 2];
  first() {
    var _ref, _ref2;
    return _atMaybeArray(_ref = _sliceMaybeArray(_ref2 = this.list).call(_ref2, 0)).call(_ref, 0);
  }
}
const c = new C();
if (false) _Object$assign(c.list, {
  slice() {
    return 'x';
  }
});
class D {
  list = [1, 2];
  has() {
    var _ref3, _ref4;
    return _includes(_ref3 = _concatMaybeArray(_ref4 = this.list).call(_ref4, [])).call(_ref3, 1);
  }
}
const d = new D();
_Object$assign(d.list, {
  concat() {
    return 'x';
  }
});
[c.first(), d.has()];