import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.all-settled";
import "core-js/modules/es.promise.try";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Two distinct non-dependency Promise statics (`try` and `allSettled`) via `super` keep both calls observable.
class A extends Promise {
  static f() {
    return super.try(() => 1);
  }
  static g() {
    return super.allSettled([]);
  }
}