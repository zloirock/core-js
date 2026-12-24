import _Array$from from "@core-js/pure/actual/array/from";
import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
// Capture the original receiver before reading name. Its getter can change C.
// The static guard and the native extra slot must use that same receiver.
let C = flag ? Array : user;
export function rebind() {
  C = other;
}
const _ref = C;
const label = _nameMaybeFunction(_ref);
const from = _ref === Array ? _Array$from : _ref.from;
const {
  extra
} = _ref;
use(label, from, extra);