// A static method of a class with an ancestor from another module can have callers this file
// does not spell. `Array` reaches it as the default and as an argument, so the modules of
// every `Array` static are added, not those of `from` alone.
import Base from './base.mjs';
class C extends Base {
  static list({ from } = Array) {
    return from([1, 2]);
  }
}
new C();
export const lists = [C.list(Array), C.list()];
