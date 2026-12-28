// The static method of a class with an ancestor from another module reads `from` off a nested
// slot. `Array` reaches it as the nested default and inside an argument: the modules of every
// `Array` static are added.
import Base from './base.mjs';
class C extends Base {
  static list({ source: { from } = Array }) {
    return from([1]);
  }
}
new C();
export const lists = [C.list({ source: Array }), C.list({})];
