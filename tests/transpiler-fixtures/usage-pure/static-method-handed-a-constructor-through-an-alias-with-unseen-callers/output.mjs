import _Array$from from "@core-js/pure/actual/array/from";
// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible call hands `read` the constructor through a constant alias. The read takes the
// `Array.from` helper only when its argument is `Array`.
import Base from './base.mjs';
const Ctor = Array;
class C extends Base {
  static read(source) {
    return (source === Array ? _Array$from : source.from.bind(source))([1]);
  }
}
new C();
export const list = C.read(Ctor);