import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
// The constructor reads `name` and calls another static method through `new.target`; neither
// reaches `last`, so its one caller stays the visible call. It passes `true`: the key is `at`,
// and the array `at` helper is taken. The read of `name` takes the function `name` helper.
class C {
  constructor() {
    this.label = _nameMaybeFunction(new.target);
    new.target.count();
  }
  static count() {}
  static last(c) {
    var _ref;
    return _atMaybeArray(_ref = [1]).call(_ref, -1);
  }
}
export const r = [new C().label, C.last(true)];