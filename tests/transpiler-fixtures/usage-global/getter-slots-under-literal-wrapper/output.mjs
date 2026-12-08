import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.global-this";
import "core-js/modules/es.weak-set.constructor";
import "core-js/modules/web.dom-collections.iterator";
// In usage-global, the getter returning `globalThis` injects `globalThis` and `WeakSet`; the getter
// returning opaque `second` injects no `Promise` module.
export function read(second) {
  const {
    set: {
      WeakSet: weak
    },
    map: {
      Promise: promise
    }
  } = {
    get set() {
      return globalThis;
    },
    get map() {
      return second;
    }
  };
  return [weak, promise];
}