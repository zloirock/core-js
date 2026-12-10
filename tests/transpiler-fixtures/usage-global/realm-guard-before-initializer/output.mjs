import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.global-this";
// Usage-global parity for a closure declared before the realm initializer: loads globalThis,
// the Promise constructor bundle, and the named static `resolve` (pure distinguishes the whole constructor).
function f() {
  return g.Promise.resolve(1);
}
var g = globalThis;
export const result = typeof f().then;