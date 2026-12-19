import "core-js/modules/es.array.at";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.at";
// The static supplies the nested receiver. Keep the computed read and its fallback
// in the same assignment when the selected function lacks the property.
let method;
({
  of: {
    ['at']: method = 17
  }
} = Array);
use(method);