import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// Capturing `Bag.from` (`es.array.from`) and reading `Bag.of` inside `read()` (`es.array.of`)
// keep both inherited static sites independently observable.
export const result = (() => {
  class Bag extends Array {}
  const from = Bag.from;
  function read() {
    return Bag.of(5);
  }
  return [read()[0], from.call(Bag, [6])[0]];
})();