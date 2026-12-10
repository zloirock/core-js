import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.all-settled";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A later alias of a conditionally initialized realm binding injects `globalThis` and
// `Promise.allSettled` in usage-global (the pure twin locks the identity guard and full namespace).
function read(flag) {
  if (flag) {
    var realm = globalThis;
  }
  const held = realm;
  return held.Promise.allSettled([]);
}