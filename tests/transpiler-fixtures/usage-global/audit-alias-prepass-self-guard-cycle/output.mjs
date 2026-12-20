import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.race";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Legacy self-guards (`var P = P || Legacy`, `var O = typeof O !== 'undefined' ? O : Legacy`)
// break the alias-prepass cycle and keep inner reads native: outer aliases inject `Promise.race`
// and `Object.fromEntries`, while inner reads of `allSettled` and `groupBy` must inject neither.
const {
  Promise: P
} = globalThis;
export const raced = P.race([1]);
export function orGuard(Legacy) {
  var P = P || Legacy;
  return P.allSettled([2]);
}
const {
  Object: O
} = globalThis;
export const entries = O.fromEntries([]);
export function typeofGuard(Legacy) {
  var O = typeof O !== 'undefined' ? O : Legacy;
  return O.groupBy([2], x => x);
}