import "core-js/modules/es.array.at";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat";
import "core-js/modules/es.string.at";
// Both reads address the original parameter, even after the first assignment
// rebinds it. Keep the receiver until the second read.
export function read(xs) {
  let flat;
  ({
    at: xs,
    flat
  } = xs);
  return flat;
}