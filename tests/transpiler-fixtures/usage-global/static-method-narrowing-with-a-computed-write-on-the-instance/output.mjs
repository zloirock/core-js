import "core-js/modules/es.array.at";
// A write through a computed key on the instance reads nothing from it, so construction cannot
// reach the static method: the visible caller narrows the key, and `es.array.at` alone is added.
class C {
  constructor(options) {
    for (const key in options) this[key] = options[key];
  }
  static last(fromEnd) {
    return [1, 2][fromEnd ? 'at' : 'slice'](-1);
  }
}
new C({
  size: 1
});
export const last = C.last(true);