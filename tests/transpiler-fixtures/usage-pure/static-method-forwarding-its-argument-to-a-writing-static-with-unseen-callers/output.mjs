import _Array$from from "@core-js/pure/actual/array/from";
// The class has an ancestor from another module, so its static methods can be called from there
// too. `patch` hands its argument to `inner`, which writes `from` on it, and the visible call
// hands `patch` the `Array` constructor. The read below takes the `Array.from` helper only until
// that write has run on `Array` itself.
import Base from './base.mjs';
var _Array$fromWritten;
class C extends Base {
  static inner(target) {
    target.from = () => [9], target === Array && (_Array$fromWritten = true);
  }
  static patch(target) {
    C.inner(target);
  }
}
new C();
C.patch(Array);
export const list = (!_Array$fromWritten ? {
  from: _Array$from.bind(Array)
} : Array).from([1]);