import _Array$from from "@core-js/pure/actual/array/from";
// The class has an ancestor from another module, so its static methods can be called from there
// too. `patch` may write `from` on its argument and then reads it. The read takes the `Array.from`
// helper while the argument is `Array` and that write has not run on it.
import Base from './base.mjs';
var _Array$fromWritten;
class C extends Base {
  static patch(target, replace) {
    if (replace) target.from = () => [9], target === Array && (_Array$fromWritten = true);
    return (target === Array && !_Array$fromWritten ? _Array$from : target.from.bind(target))([1]);
  }
}
new C();
export const list = C.patch(Array, false);