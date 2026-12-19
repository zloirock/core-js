import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// The guard describes the old function. The assignment can replace it
// with an array, so the subsequent includes call still needs a polyfill.
export function read(xs) {
  if (typeof xs === 'function') {
    let flat;
    ({
      at: xs,
      flat
    } = xs);
    return [xs.includes(42), flat];
  }
}