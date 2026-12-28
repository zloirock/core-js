import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// A function in an instance field reads its own `new.target`, not the class, so the one visible
// call of `last` still narrows the key to `at`: the array `at` helper is taken. In the second
// class the field function also returns the instance, and `constructor` on it reaches the class:
// another caller can take the string branch of `has`, so the generic `includes` helper stays.
class Kept {
  f = function () {
    return new.target;
  };
  static last(fromEnd) {
    var _ref;
    return _atMaybeArray(_ref = [1, 2]).call(_ref, -1);
  }
}
const kept = new Kept();
export const last = [kept.f(), Kept.last(true)];
class Shared {
  f = function () {
    return [this, new.target];
  };
  static has(list) {
    var _ref2;
    return _includes(_ref2 = list ? [1] : 'a').call(_ref2, 1);
  }
}
const shared = new Shared();
export const has = [shared.f(), Shared.has(true)];