import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
// The getter supplies both methods. Read them once from its result
// without wrapping the same pair again in the function body.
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
    return flag ? [1] : [2];
  }
}) {
  return [at, includes];
}
use(read());