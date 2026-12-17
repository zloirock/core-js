import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// A constant replacement can still supply the live method. Preserve
// the sibling assignment and read the last value of profile.
const key = 'profile';
let other, at;
_ref = {
  other: 1,
  profile: [1],
  [key]: [7]
};
({
  other
} = _ref);
at = _atMaybeArray(_ref.profile);
use(other, at);