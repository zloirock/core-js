import "core-js/modules/es.array.at";
// The constructor calls the static method `other` through `new.target`. The method with the
// empty name is not reached that way, so its one visible call still narrows the key to `at`:
// the module of `at` is added.
class C {
  constructor() {
    new.target.other();
  }
  static other() {}
  static ''(fromEnd) {
    return [1, 2][fromEnd ? 'at' : 'slice'](-1);
  }
}
new C();
export const last = C[''](true);