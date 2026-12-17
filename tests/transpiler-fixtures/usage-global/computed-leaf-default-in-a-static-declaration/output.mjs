import "core-js/modules/es.array.at";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.at";
// The nested method may be absent on the static function. Apply its
// leaf default after the lookup, including on the second pass.
const {
  a: {
    of: {
      ['at']: method = 17
    } = {}
  }
} = {
  a: Array
};
use(method);