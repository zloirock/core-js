// The static function supplies the iterator receiver. A missing iterator
// selects the leaf default even when the host assignment is consumed.
let method;
({ of: { [Symbol.iterator]: method = 17 } } = Array);
use(method);
