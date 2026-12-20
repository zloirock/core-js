import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.try";
// Async static method reading `super.try(...)` on an extended `Promise` injects `es.promise.try`
// beyond the async Promise constructor bundle.
class C extends Promise {
  static async m() {
    return super.try(() => 1);
  }
}