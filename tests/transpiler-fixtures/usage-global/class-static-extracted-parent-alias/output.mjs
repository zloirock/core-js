import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// Capturing `B.from` through a parent class alias (`es.array.from`) and reading `Bag.of` inside
// `read()` (`es.array.of`) keep both inherited static sites independently observable.
export const result = (() => {
  class Base extends Array {}
  const B = Base;
  class Bag extends B {
    read() {
      return Bag.of(5);
    }
  }
  const from = B.from;
  return [new Bag().read()[0], from.call(B, [6])[0]];
})();