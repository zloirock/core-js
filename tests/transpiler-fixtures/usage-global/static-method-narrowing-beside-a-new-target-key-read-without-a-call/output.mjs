import "core-js/modules/es.array.at";
// The constructor reads the static method `helper` off `new.target` without calling it. Only
// `helper` is reached that way, so the one visible call of `last` still narrows the key to `at`:
// the module of `at` is added.
class C {
  constructor() {
    this.ready = Boolean(new.target.helper);
  }
  static helper() {}
  static last(fromEnd) {
    return [1, 2][fromEnd ? 'at' : 'slice'](-1);
  }
}
new C();
export const last = C.last(true);