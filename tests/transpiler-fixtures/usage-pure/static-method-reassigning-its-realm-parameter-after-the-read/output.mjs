import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible call hands `read` the global object, and `read` assigns its parameter after
// reading through it. The read takes the `Array.from` helper only when the constructor it finds
// there is `Array`.
import Base from './base.mjs';
class C extends Base {
  static read(realm) {
    var _ref;
    const list = (_ref = realm.Array, _ref === Array ? _Array$from([1]) : _ref.from([1]));
    realm = null;
    return list;
  }
}
new C();
export const list = C.read(_globalThis);