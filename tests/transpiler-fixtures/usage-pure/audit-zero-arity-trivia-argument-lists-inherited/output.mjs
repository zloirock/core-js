import _Array$from from "@core-js/pure/actual/array/from";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _Array$of from "@core-js/pure/actual/array/of";
var _ref;
// Zero-argument `super.from(/* none */)`, `this.of(/* none */)`, and chained `.flat(// tail)` calls emit no leading comma.
const a = [[1]];
class A extends Array {
  static f() {
    return _Array$from.call(this) /* none */;
  }
  static g() {
    return _Array$of.call(this) /* none */;
  }
}
export const inherited = A.f();
export const inheritedViaThis = A.g();
export const hops = _flatMaybeArray(_ref = _flatMaybeArray(a).call(a)).call(_ref) // tail
;