import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// No key here can supply profile. Its default alone supplies at,
// even though evaluating the literal twice would recreate a getter.
const {
  profile: {
    at
  } = {
    at: _atMaybeArray([1])
  }
} = {
  get other() {
    return 1;
  }
};
use(at);