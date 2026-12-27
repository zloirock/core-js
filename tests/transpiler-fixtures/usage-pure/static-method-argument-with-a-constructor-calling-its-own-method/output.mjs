import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The constructor calls a method of its own class that hands the instance to nobody, so every
// caller of the static method stays visible. The one call passes `true`: the key is `at`, and
// the array `at` helper is taken.
class C {
  constructor() {
    this.init();
  }
  init() {
    this.ready = true;
  }
  static last(c) {
    var _ref;
    return _atMaybeArray(_ref = [1]).call(_ref, -1);
  }
}
export const r = [new C().ready, C.last(true)];