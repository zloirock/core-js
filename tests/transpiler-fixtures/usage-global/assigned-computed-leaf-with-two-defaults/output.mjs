import "core-js/modules/es.array.at";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.at";
// The outer default cannot replace the leaf default. The inner read still
// selects the fallback on a missing property of the supplied static.
let method;
({
  of: {
    ['at']: method = 17
  } = {}
} = Array);
use(method);