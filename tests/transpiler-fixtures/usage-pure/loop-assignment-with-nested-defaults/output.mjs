import _at from "@core-js/pure/actual/instance/at";
// The assignment moved out of a loop head must read the selected receiver.
// A fallback for the method itself is separate from the missing data slot.
let at;
for (const _ref2 of [{
  data: 'xy'
}, {}]) {
  var _ref, _ref3;
  ({
    data: _ref = []
  } = _ref2);
  at = (_ref3 = _at(_ref)) === void 0 ? 1 : _ref3;
  use(at.call([1, 2], -1));
}