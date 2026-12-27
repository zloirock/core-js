import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// The class has an ancestor from another module, so its static methods can be called from there
// too. `read` is handed the global object, writes `from` on its `Array` and reads it back, both
// through a constant computed key. The write records that it ran on `Array`, and the read takes
// the `Array.from` helper only while it has not.
import Base from './base.mjs';
var _Array$fromWritten;
class C extends Base {
  static read(realm) {
    var _ref;
    const key = 'Array';
    {
      var _staticReceiver = realm[key];
      _staticReceiver.from = () => [9], _staticReceiver === Array && (_Array$fromWritten = true);
    }
    return _ref = realm[key], _ref === Array && !_Array$fromWritten ? _Array$from([1]) : _ref.from([1]);
  }
}
new C();
export const list = C.read(_globalThis);