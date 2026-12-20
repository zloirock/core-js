import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// A numeric object key names a property. Keep the instance read distinct
// from positional destructuring through an iterator.
let read;
({
  0: {
    at: read
  }
} = box);
use(read);