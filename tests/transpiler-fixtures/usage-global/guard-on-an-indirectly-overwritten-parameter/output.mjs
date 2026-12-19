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
// Reading the receiver through a local alias can revisit the
// parameter while its pattern is being lowered. Keep the write.
export function read(xs, other) {
  let box = xs;
  if (other) box = other;
  if (typeof xs === 'function') {
    let flat;
    ({
      at: xs,
      flat
    } = box);
    return [xs.includes(42), flat];
  }
}