import "core-js/modules/es.array.at";
// A function expression as the ancestor is read like a function declaration: its body runs no
// code that reaches the static method, so the visible caller narrows the key: `es.array.at` alone.
const Base = function () {
  this.ready = true;
};
class C extends Base {
  static last(fromEnd) {
    return [1, 2][fromEnd ? 'at' : 'slice'](-1);
  }
}
new C();
export const last = C.last(true);