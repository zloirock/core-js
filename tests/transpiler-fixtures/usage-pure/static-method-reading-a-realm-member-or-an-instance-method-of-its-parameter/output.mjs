import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _replaceAllMaybeString from "@core-js/pure/actual/string/instance/replace-all";
// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible calls hand `read` the global object and a string. The string read takes the
// instance helper of `replaceAll`, and the other read takes the `Array.from` helper only when the
// constructor it finds there is `Array`.
import Base from './base.mjs';
class C extends Base {
  static read(value) {
    var _ref;
    return typeof value === 'string' ? _replaceAllMaybeString(value).call(value, 'a', 'b') : (_ref = value.Array, _ref === Array ? _Array$from([1]) : _ref.from([1]));
  }
}
new C();
C.read(_globalThis);
export const text = C.read('aba');