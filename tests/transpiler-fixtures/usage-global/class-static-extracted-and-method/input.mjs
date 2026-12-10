// Capturing `Bag.fromAsync` (`es.array.from-async`) beside `super.from` (`es.array.from`) and
// `Bag.of` (`es.array.of`) keeps all three inherited static sites independently observable.
export const result = (() => {
  class Base extends Array {}
  class Bag extends Base {
    static fromBase(xs) { return super.from(xs); }
    read() { return Bag.of(5); }
  }
  const fromAsync = Bag.fromAsync;
  return [new Bag().read()[0], fromAsync.call(Bag, [6])];
})();
