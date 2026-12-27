import _Array$from from "@core-js/pure/actual/array/from";
import _Iterator from "@core-js/pure/actual/iterator";
// The constructor reads a computed key of the instance through `??=`, and the key can spell
// `constructor`: the class reaches its own static method there with another argument than the
// visible call passes. The method keeps both receivers: the helper of `Array.from` and the pure
// `Iterator`.
let reader;
class C {
  constructor(key) {
    const Target = this[key] ??= Array;
    reader = Target.read(false);
  }
  static read(fromArray) {
    var _ref;
    return _ref = fromArray ? Array : _Iterator, _ref === Array ? _Array$from([1]) : _ref.from([1]);
  }
}
new C('constructor');
export const first = C.read(true);
export const rest = reader;