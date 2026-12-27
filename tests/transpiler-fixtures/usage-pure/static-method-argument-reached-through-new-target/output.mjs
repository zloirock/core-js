import _Array$from from "@core-js/pure/actual/array/from";
import _Iterator from "@core-js/pure/actual/iterator";
// The constructor calls a static method of its class through `new.target` with another argument
// than the visible call passes, so the argument does not settle the receiver: the method keeps
// the `Array.from` helper and the pure `Iterator`.
class C {
  constructor() {
    this.items = new.target.read(false);
  }
  static read(c) {
    var _ref;
    return _ref = c ? Array : _Iterator, _ref === Array ? _Array$from([1]) : _ref.from([1]);
  }
}
export const r = [C.read(true), new C().items];