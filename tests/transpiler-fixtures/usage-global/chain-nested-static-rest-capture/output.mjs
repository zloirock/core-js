import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.get-own-property-symbols";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// Chained nested destructuring assignments each inject their own distinct static
// (`es.array.of` on the outer level, `es.array.from-async` on the inner level).
let of, fromAsync, rest;
const source = {
  w: Array,
  extra: 1
};
const held = {
  w: {
    of
  },
  ...rest
} = {
  w: {
    fromAsync
  },
  ...rest
} = source;
use(held === source, of(1), fromAsync([1]), rest);