import _Array$from from "@core-js/pure/actual/array/from";
// The parameter default names `Array`, `Array.from` is written below the first calls, and the
// class has an ancestor from another module. The parameter keeps its value: the helper serves it
// only while the value is `Array` itself and `from` is not yet written.
import Base from './base.mjs';
var _Array$fromWritten;
class C extends Base {
  static list(_ref = Array) {
    let from = _ref === Array && !_Array$fromWritten ? _Array$from : _ref.from;
    return from([1]);
  }
}
new C();
export const before = [C.list(Array), C.list()];
Array.from = () => [99], _Array$fromWritten = true;
export const after = [C.list(), C.list(Array)];