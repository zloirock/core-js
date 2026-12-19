import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.array.push";
import "core-js/modules/es.string.iterator";
// The sequenced argument runs its effect and supplies Array. The parameter reads from, and arguments[0]
// observes the constructor. Usage-global keeps the call intact.
export const effects = [];
export const r = (() => {
  return function ({
    from
  } = Object) {
    return [from([4])[0], arguments[0] === Array];
  }((effects.push("argument"), Array));
})();