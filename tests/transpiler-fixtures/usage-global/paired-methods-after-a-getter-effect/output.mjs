import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
// The getter runs the effect once before returning the array.
// Both methods come from this array, including on a second pass.
function key() {
  observe();
  return 'row';
}
function read({
  [key()]: {
    at,
    includes
  }
} = {
  get row() {
    return log(), [value];
  }
}) {
  return [at, includes];
}
use(read());