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
// Passing `pick && Array` to a function that observes `arguments[0] === Array` exposes `Array`
// and loads its static family in usage-global (the pure twin locks keeping parameter reads native).
export const effects = [];
export const r = (() => {
  const pick = Math.random() < 2;
  return function ({
    from
  }) {
    void from;
    return arguments[0] === Array;
  }(pick && Array);
})();