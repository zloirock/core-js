import "core-js/modules/es.array.at";
// The constructor calls a method of its own class that hands the instance to nobody, so every
// caller of the static method stays visible. The one call passes `true`: the key is `at`, and
// the `Array.prototype.at` module is added.
class C {
  constructor() {
    this.init();
  }
  init() {
    this.ready = true;
  }
  static last(c) {
    return [1][c ? 'at' : 'slice'](-1);
  }
}
export const r = [new C().ready, C.last(true)];