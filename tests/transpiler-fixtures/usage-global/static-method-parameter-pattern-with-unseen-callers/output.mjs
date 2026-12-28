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
// The instance hands its class out through `constructor`, so the static method is also called
// under another name, there with an object that has its own `from`. The direct call hands `Array`
// to a method whose callers are not all known: the modules of every `Array` static are added.
class C {
  static read({
    from
  }) {
    return from([1]);
  }
}
const seen = new C().constructor;
export const lists = [seen.read({
  from: () => [9]
}), C.read(Array)];