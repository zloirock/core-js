import _Array$from from "@core-js/pure/actual/array/from";
// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible call hands `read` the constructor a function returns, and the method replaces
// `from` on it between two reads. Each read takes the `Array.from` helper only when its argument is
// `Array` and no call has written to `Array` yet, so the second one gets the function just written.
import Base from './base.mjs';
var _Array$fromWritten;
function choose() {
  return Array;
}
class C extends Base {
  static read(source) {
    const first = (source === Array && !_Array$fromWritten ? _Array$from : source.from.bind(source))([1]);
    source.from = () => [9], source === Array && (_Array$fromWritten = true);
    return [first, (source === Array && !_Array$fromWritten ? _Array$from : source.from.bind(source))([1])];
  }
}
new C();
export const lists = C.read(choose());