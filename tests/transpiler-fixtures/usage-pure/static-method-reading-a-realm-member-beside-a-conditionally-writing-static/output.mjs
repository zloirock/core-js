import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// The class has an ancestor from another module, so its static methods can be called from there
// too. `patch` may write `from` on the `Array` of the global object it is handed, and `read` reads
// the same member. The read takes the `Array.from` helper while the constructor is `Array` and
// that write has not run on it.
import Base from './base.mjs';
var _Array$fromWritten;
class C extends Base {
  static patch(realm, replace) {
    if (replace) {
      var _staticReceiver = realm.Array;
      _staticReceiver.from = () => [9], _staticReceiver === Array && (_Array$fromWritten = true);
    }
  }
  static read(realm) {
    var _ref;
    return _ref = realm.Array, _ref === Array && !_Array$fromWritten ? _Array$from([1]) : _ref.from([1]);
  }
}
new C();
C.patch(_globalThis, false);
export const list = C.read(_globalThis);