// A static method of a class with an ancestor from another module can have callers this file
// does not spell, so its parameter keeps the argument. The default `Array` and the visible
// `Array` argument select the `Array.from` helper by identity; another receiver keeps its own.
import Base from './base.mjs';
class C extends Base {
  static list({ from } = Array) {
    return from([1, 2]);
  }
}
new C();
export const lists = [C.list(Array), C.list()];
