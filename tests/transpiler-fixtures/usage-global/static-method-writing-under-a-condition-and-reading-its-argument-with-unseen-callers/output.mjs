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
// too. `patch` may write `from` on its argument and then reads it. The argument hands `Array`
// over: the modules of every `Array` static are added.
import Base from './base.mjs';
class C extends Base {
  static patch(target, replace) {
    if (replace) target.from = () => [9];
    return target.from([1]);
  }
}
new C();
export const list = C.patch(Array, false);