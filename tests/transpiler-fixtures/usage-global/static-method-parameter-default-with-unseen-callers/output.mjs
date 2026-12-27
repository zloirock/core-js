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
// A static method of a class with an ancestor from another module can have callers this file
// does not spell. `Array` reaches it as the default and as an argument, so the modules of
// every `Array` static are added, not those of `from` alone.
import Base from './base.mjs';
class C extends Base {
  static list({
    from
  } = Array) {
    return from([1, 2]);
  }
}
new C();
export const lists = [C.list(Array), C.list()];