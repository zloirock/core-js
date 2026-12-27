import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// A constructor that only writes a field, or only calls `super()`, runs no member of its class,
// so a fluent method returning `this` hands the instance to nobody. The static methods keep
// the narrowing by their visible callers: only the `at` and `includes` helpers are injected.
class Counter {
  constructor() {
    this.count = 1;
  }
  add() {
    return this;
  }
  static last(fromEnd) {
    var _ref;
    return _atMaybeArray(_ref = [1, 2]).call(_ref, -1);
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
    var _ref2;
    return _includesMaybeArray(_ref2 = [1, 2]).call(_ref2, 1);
  }
}
new Counter();
new Child();
export const picks = [Counter.last(true), Child.has(true)];