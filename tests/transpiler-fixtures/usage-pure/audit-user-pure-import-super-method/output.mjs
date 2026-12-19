// User already imported the full pure Promise entry under a custom name and extends it -
// `@core-js/pure/actual/promise` already includes `Promise.try`, so `super.try(...)` stays native.
import MyPromise from '@core-js/pure/actual/promise';
class C extends MyPromise {
  static m() {
    return super.try(() => 1);
  }
}