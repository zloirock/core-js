import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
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
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A closed caller census supplies `globalThis` through a literal spine; `of` and computed
// `'fromAsync'` keep both static reads observable independently of array-pattern's `es.array.from`.
const events = [];
function read({
  w: [{
    Array: {
      of,
      [(events.push('key'), 'fromAsync')]: fromAsync,
      length
    }
  }]
}) {
  return [of(4)[0], fromAsync([5]), length];
}
use(read({
  w: [globalThis]
}), events);