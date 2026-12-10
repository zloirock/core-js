import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.find";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Native properties retain their source position between independent positional reads.
// Distinct methods keep both flat reads and the nested read independently observable.
export function read(rows) {
  const [{
    at: first,
    other,
    find: second,
    includes
  }] = rows;
  return [first, other, second, includes];
}
export function nested(rows) {
  const [{
    y: {
      other,
      findLast
    }
  }] = rows;
  return [other, findLast];
}