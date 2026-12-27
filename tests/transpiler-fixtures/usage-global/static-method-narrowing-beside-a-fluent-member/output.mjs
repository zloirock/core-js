import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
// A constructor that only writes a field, or only calls `super()`, runs no member of its class,
// so a fluent method returning `this` hands the instance to nobody. The static methods keep the
// narrowing by their visible callers: `es.array.at` and `es.array.includes` alone are added.
class Counter {
  constructor() {
    this.count = 1;
  }
  add() {
    return this;
  }
  static last(fromEnd) {
    return [1, 2][fromEnd ? 'at' : 'slice'](-1);
  }
}
class Base {
  chain() {
    return this;
  }
}
class Child extends Base {
  constructor() {
    super();
  }
  static has(strict) {
    return [1, 2][strict ? 'includes' : 'indexOf'](1);
  }
}
new Counter();
new Child();
export const picks = [Counter.last(true), Child.has(true)];