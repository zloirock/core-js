import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// Dispatch on the selected receiver, including a supplied slot.
// The receiver default runs only when that slot is undefined.
const list = [];
function use() {/* empty */}
function withDefault(_ref = {}) {
  var _ref2;
  let includes = _includesMaybeArray((_ref2 = _ref.i2) === void 0 ? list : _ref2);
  return includes;
}
use(withDefault());