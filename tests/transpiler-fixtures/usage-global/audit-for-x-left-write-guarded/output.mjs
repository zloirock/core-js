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
// Writes nested in a `for-x` left-hand side run 0+ times and do not kill the pre-loop `Array`
// value; `fromAsync` and `of` keep both loops observable independently of `for-of` syntax.
let M = Array;
for (const {
  z = M = Object
} of []) {
  void z;
}
export const y = M.fromAsync([1]);
let N = Array;
const sink = {};
for (sink[N = Object] in {
  a: 1
}) {
  break;
}
export const w = N.of(2);