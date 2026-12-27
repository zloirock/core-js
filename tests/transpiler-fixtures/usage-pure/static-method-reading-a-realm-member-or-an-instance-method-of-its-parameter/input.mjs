// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible calls hand `read` the global object and a string. The string read takes the
// instance helper of `replaceAll`, and the other read takes the `Array.from` helper only when the
// constructor it finds there is `Array`.
import Base from './base.mjs';
class C extends Base {
  static read(value) {
    return typeof value === 'string' ? value.replaceAll('a', 'b') : value.Array.from([1]);
  }
}
new C();
C.read(globalThis);
export const text = C.read('aba');
