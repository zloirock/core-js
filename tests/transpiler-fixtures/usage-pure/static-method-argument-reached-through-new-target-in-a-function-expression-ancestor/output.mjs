import _Array$from from "@core-js/pure/actual/array/from";
import _Iterator from "@core-js/pure/actual/iterator";
// The ancestor is a function expression that calls the static method through `new.target` with
// another argument than the visible call passes. The method keeps both receivers: the helper of
// `Array.from` and the pure `Iterator`.
let reader;
const Base = function () {
  reader = new.target.read(false);
};
class C extends Base {
  static read(fromArray) {
    var _ref;
    return _ref = fromArray ? Array : _Iterator, _ref === Array ? _Array$from([1]) : _ref.from([1]);
  }
}
new C();
export const first = C.read(true);
export const rest = reader;