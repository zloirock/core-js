import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// A constant key selects the same static at both positions.
// Keep the first read native and serve the second even on a single pass.
const key = 'from';
export function read({
  // core-js-disable-next-line
  [key]: first,
  [key]: second,
  of
} = Array) {
  return [first, second, of];
}