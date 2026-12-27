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
// too. The call passing `Array` skips the deletion, and the other call deletes the same key from an
// object of its own. `Array` is handed to the method as an argument: the modules of every `Array`
// static are added.
import Base from './base.mjs';
function pick() {
  return Array;
}
class C extends Base {
  static remove(target, drop) {
    return drop ? delete target.from : false;
  }
}
new C();
C.remove(pick(), false);
C.remove({
  from: () => [9]
}, true);
export const list = Array.from([1]);