import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Both assignments must stay inside the unbraced branch.
// The computed key runs once before either binding is set.
let id, method;
if (enabled) {
  _ref = {
    id: 1,
    profile: [1],
    [(observe(), 'other')]: [7]
  };
  ({
    id
  } = _ref);
  method = _atMaybeArray(_ref.profile);
}
use(id, method);