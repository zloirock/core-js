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
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Spread-shifted array wrappers feeding object-nested destructuring inject `es.array.from-async`
// and `es.array.of` independently of spread syntax's `es.array.from`.
const [, {
  Array: {
    fromAsync
  }
}] = [...[1], globalThis];
fromAsync([1]);
const [{
  Array: {
    of
  }
}] = [...[], globalThis];
of(2);