import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2;
// Computed-string-literal write `shadowed['pick'] = ...` shadows the method `pick` later read via
// non-computed access (`shadowed.pick()`), degrading its return narrowing to generic `_at`; a
// computed write to a different key (`untouched['other']`) on a separate class leaves
// `untouched.pick().includes(1)` narrowed to `_includesMaybeArray`.
class Shadowed {
  pick() {
    return [1, 2, 3];
  }
}
const shadowed = new Shadowed();
shadowed['pick'] = () => 'zz';
export const degraded = _at(_ref = shadowed.pick()).call(_ref, 0);
class Untouched {
  pick() {
    return [1, 2, 3];
  }
}
const untouched = new Untouched();
untouched['other'] = () => 'zz';
export const narrowed = _includesMaybeArray(_ref2 = untouched.pick()).call(_ref2, 1);