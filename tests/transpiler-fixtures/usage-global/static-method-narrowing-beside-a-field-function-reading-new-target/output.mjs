import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.includes";
// A function in an instance field reads its own `new.target`, not the class, so the one visible
// call of `last` still narrows the key to `at`: only its module is added. In the second class
// the field function also returns the instance, and `constructor` on it reaches the class:
// another caller can take the string branch of `has`, so both `includes` modules are added.
class Kept {
  f = function () {
    return new.target;
  };
  static last(fromEnd) {
    return [1, 2][fromEnd ? 'at' : 'slice'](-1);
  }
}
const kept = new Kept();
export const last = [kept.f(), Kept.last(true)];
class Shared {
  f = function () {
    return [this, new.target];
  };
  static has(list) {
    return (list ? [1] : 'a').includes(1);
  }
}
const shared = new Shared();
export const has = [shared.f(), Shared.has(true)];