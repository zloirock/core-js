import "core-js/modules/es.array.at";
// The constructor calls the static method `other` off `new.target`, and the key stands in
// parentheses. Only `other` is reached that way, so the one visible call of `last` still narrows
// the key to `at`: the module of `at` is added.
class C {
  constructor() {
    new.target['other']();
  }
  static other() {}
  static last(fromEnd) {
    return [1, 2][fromEnd ? 'at' : 'slice'](-1);
  }
}
new C();
export const last = C.last(true);