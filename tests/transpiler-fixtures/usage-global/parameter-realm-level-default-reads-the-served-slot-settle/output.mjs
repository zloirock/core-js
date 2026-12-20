import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.all-settled";
import "core-js/modules/es.promise.race";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.weak-set.constructor";
import "core-js/modules/web.dom-collections.iterator";
// A parameter default referencing a `globalThis` alias serves `Promise` statics and keeps `= WeakSet` live.
const realm = globalThis;
export function settle({
  Promise: {
    allSettled,
    race
  } = WeakSet
} = realm) {
  return [allSettled, race];
}