import _Array$from from "@core-js/pure/actual/array/from";
// The class has an ancestor from another module, so its static methods can be called from there
// too. Both visible calls hand `read` the constructor through a constant alias, and `Array.from`
// is replaced between them. The write records that it ran, and the read takes the `Array.from`
// helper only when its argument is `Array` and the write has not run.
import Base from './base.mjs';
var _Array$fromWritten;
const Ctor = Array;
class C extends Base {
  static read(source) {
    return (source === Array && !_Array$fromWritten ? _Array$from : source.from.bind(source))([1]);
  }
}
new C();
export const before = C.read(Ctor);
Array.from = () => [9], _Array$fromWritten = true;
export const after = C.read(Ctor);