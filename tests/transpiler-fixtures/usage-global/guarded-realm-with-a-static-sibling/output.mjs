import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.all";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Capture the guarded Array and its static sibling together.
// A second pass must not import a constructor for the unused read.
export function read(cond, custom) {
  const r = cond ? window : {
    Array: custom,
    Promise: window.Promise
  };
  const {
    Array: {
      from
    },
    Promise: {
      all
    }
  } = r;
  return [from, all];
}