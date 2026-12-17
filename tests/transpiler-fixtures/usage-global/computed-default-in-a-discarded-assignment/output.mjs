import "core-js/modules/es.array.at";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.at";
// The discarded result still writes the fallback. Consuming the parent
// static must not erase the assignment inside the sequence.
let method;
const key = 'at';
flag && ({
  of: {
    [key]: method = 17
  }
} = Array, 0);
use(method);