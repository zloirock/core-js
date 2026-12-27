import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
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
import "core-js/modules/web.dom-collections.iterator";
// A regular method reads a computed key of the instance, and its one call passes `size`, so the
// instance does not hand its class out. The argument of a static generator with a parameter pattern
// still counts as handed over, more than this closed class needs: the modules of every `Array` static
// are added, beside the modules the generator itself needs.
class C {
  size = 2;
  get(key) {
    return this[key];
  }
  static *list({
    from
  }) {
    yield from([1]);
  }
}
const item = new C();
export const size = item.get('size');
export const first = C.list(Array).next().value;