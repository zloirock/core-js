// The class has an ancestor from another module, so its static methods can be called from there
// too. Both visible calls hand `read` the constructor through a constant alias, and `Array.from`
// is replaced between them. The write records that it ran, and the read takes the `Array.from`
// helper only when its argument is `Array` and the write has not run.
import Base from './base.mjs';
const Ctor = Array;
class C extends Base {
  static read(source) {
    return source.from([1]);
  }
}
new C();
export const before = C.read(Ctor);
Array.from = () => [9];
export const after = C.read(Ctor);
