import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.string.iterator";
// A `for-in` head overwrites `value` with string keys when the loop runs, while usage-global
// conservatively keeps `es.array.from-async` for the zero-iteration path.
let value = Array;
for (value in {
  a: 1
}) {
  break;
}
value.fromAsync([4]);