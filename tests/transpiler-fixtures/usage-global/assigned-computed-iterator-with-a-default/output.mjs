import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// The static function supplies the iterator receiver. A missing iterator
// selects the leaf default even when the host assignment is consumed.
let method;
({
  of: {
    [Symbol.iterator]: method = 17
  }
} = Array);
use(method);