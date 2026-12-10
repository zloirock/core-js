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
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Effectful computed key beside `of` and `fromAsync` keeps both statics observable independently
// of array-pattern syntax's `es.array.from`.
function read([{
  of,
  fromAsync,
  [(effect(), "key")]: other
} = Array]) {
  return [of(4), fromAsync([9]), other];
}
read([void 0]);