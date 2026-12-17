import _at from "@core-js/pure/actual/instance/at";
// The nested method may be absent on the static function. Apply its
// leaf default after the lookup, including on the second pass.
const {
  a: {
    of: {
      ['at']: method = 17
    } = {
      ['at']: _at({})
    }
  }
} = {
  a: Array
};
use(method);