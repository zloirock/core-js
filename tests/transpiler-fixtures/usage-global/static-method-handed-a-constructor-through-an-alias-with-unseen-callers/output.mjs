import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible call hands `read` the constructor through a constant alias. `Array` is handed
// to the method as an argument: the modules of every `Array` static are added.
import Base from './base.mjs';
const Ctor = Array;
class C extends Base {
  static read(source) {
    return source.from([1]);
  }
}
new C();
export const list = C.read(Ctor);