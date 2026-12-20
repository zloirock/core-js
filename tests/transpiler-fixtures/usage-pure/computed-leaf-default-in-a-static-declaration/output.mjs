import _Array$of from "@core-js/pure/actual/array/of";
// The nested method may be absent on the static function. Apply its
// leaf default after the lookup, including on the second pass.
const {
  ['at']: method = 17
} = _Array$of;
use(method);