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
// too. The visible call hands `read` the constructor a function returns, and the method replaces
// `from` on it between two reads. `Array` is handed to the method as an argument: the modules of
// every `Array` static are added.
import Base from './base.mjs';
function choose() {
  return Array;
}
class C extends Base {
  static read(source) {
    const first = source.from([1]);
    source.from = () => [9];
    return [first, source.from([1])];
  }
}
new C();
export const lists = C.read(choose());