import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Capitalization alone does not establish a non-null receiver.
// A nullish value throws before evaluating the key.
const {
  [(key(), 'at')]: method
} = Config;
use(method);