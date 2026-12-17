import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _flatMapMaybeArray from "@core-js/pure/actual/array/instance/flat-map";
import _withMaybeArray from "@core-js/pure/actual/array/instance/with";
// Capture the selected receiver before dispatch so both the supplied value and its default are served.
// an instance member destructured through a CALL default (`= fa()`) dispatches on the call's value:
// the call runs once, only where the default fires - top-level, in a function, an assignment and a
// parameter - and a default the host's pairing proves dead is not replaced: the paired value is read
function fa() {
  log();
  return [1, 2];
}
const {
  A: {
    at
  } = {
    at: _atMaybeArray(fa())
  }
} = {};
function h2(o) {
  var _ref;
  const flat = _flatMaybeArray((_ref = o.A) === void 0 ? fa() : _ref);
  return flat;
}
function h3(o) {
  var _ref2;
  let fm;
  ({
    A: _ref2 = fa()
  } = o);
  fm = _flatMapMaybeArray(_ref2);
  return fm;
}
function h4(_ref3 = fa()) {
  let fl = _findLastMaybeArray(_ref3);
  return fl;
}
const w = _withMaybeArray([1, 2]);
use(at, h2, h3, h4, w);