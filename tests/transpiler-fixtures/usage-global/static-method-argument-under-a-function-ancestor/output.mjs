import "core-js/modules/es.array.at";
// The ancestor is a function declared in the file that uses neither the instance nor
// `new.target`, so every caller of the static method stays visible. The one call passes `true`:
// the key is `at`, and the `Array.prototype.at` module is added.
function Base() {}
class C extends Base {
  static last(c) {
    return [1][c ? 'at' : 'slice'](-1);
  }
}
new C();
export const r = C.last(true);