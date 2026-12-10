import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Assignment heads keep writing their original targets on every iteration.
// Distinct polymorphic methods separate the two known-Array loops from the unknown-iterable loop.
let at, includes;
for ({
  at
} of [[1, 2], [3, 4]]) consume(at);
consume(at);
const target = {};
outer: for ({
  find: target.method
} of [[5, 6]]) {
  consume(target.method);
  continue outer;
}
for ({
  includes
} of unknownRows) consume(includes);