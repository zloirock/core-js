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
// The call supplies Array explicitly. The pattern reads from, and arguments[0] observes the same constructor.
// Usage-global keeps the call intact.
export const effects = [];
export const r = (() => {
  return function ({
    from
  } = Object) {
    return [from([4])[0], arguments[0] === Array];
  }(Array);
})();