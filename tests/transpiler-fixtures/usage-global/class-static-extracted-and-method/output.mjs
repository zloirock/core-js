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
// Capturing `Bag.fromAsync` (`es.array.from-async`) beside `super.from` (`es.array.from`) and
// `Bag.of` (`es.array.of`) keeps all three inherited static sites independently observable.
export const result = (() => {
  class Base extends Array {}
  class Bag extends Base {
    static fromBase(xs) {
      return super.from(xs);
    }
    read() {
      return Bag.of(5);
    }
  }
  const fromAsync = Bag.fromAsync;
  return [new Bag().read()[0], fromAsync.call(Bag, [6])];
})();