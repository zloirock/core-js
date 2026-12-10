import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.slice";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.to-reversed";
import "core-js/modules/es.array.unscopables.flat";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.find";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// One positional plan retains native iteration and emits all selected reads in source order.
// Distinct methods across nested, header, and bodyless forms keep each form independently observable.
export function nested(rows) {
  const [[{
    at
  }],, [{
    includes
  }], ...tail] = rows;
  return [at, includes, tail];
}
export function header(rows) {
  for (const [{
    find
  }, {
    findLast
  }] = rows;;) return [find, findLast];
}
export function bodyless(rows) {
  if (rows) var [{
    flat
  }, {
    toReversed
  }] = rows;
  return [flat, toReversed];
}