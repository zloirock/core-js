import _Array$from from "@core-js/pure/actual/array/from";
// The visible calls pass `Array` and `Object`, and `Object` has no `from`. The class has an
// ancestor from another module, so the parameter keeps the argument and takes the helper only
// when the argument is `Array` itself.
import Base from './base.mjs';
class C extends Base {
  static list(_ref) {
    let from = _ref === Array ? _Array$from : _ref.from;
    return from ? from([1]) : [];
  }
}
new C();
export const lists = [C.list(Array), C.list(Object)];