// User imports the same full core-js entry twice under different local names (`_Promise` and
// `MyPromise`). `#recordImportInfo` registers each binding, and because the full `actual/promise`
// entry already supplies `Promise.try`, `super.try` stays native.
import _Promise from '@core-js/pure/actual/promise';
import MyPromise from '@core-js/pure/actual/promise';
class Foo extends MyPromise {
  static run() {
    return super.try(() => 1);
  }
}
new _Promise(r => r(1));
new Foo();