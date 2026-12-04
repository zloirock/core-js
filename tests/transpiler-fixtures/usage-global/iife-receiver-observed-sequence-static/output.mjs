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
// The sequence supplies Array after the argument effect. The callee reads from and observes arguments.length.
// Usage-global keeps the call intact.
export const effects = [];
export const r = function ({
  from
} = Object) {
  return [from([4])[0], arguments.length === 1];
}((effects.push('argument'), Array));