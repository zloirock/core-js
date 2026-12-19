import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
var _ref2;
// The getter must run even when the iterator binding has a fallback.
// A symbol lookup alone misses the method on a legacy string.
const box = {
  get hit() {
    effect();
  }
};
const {
    slot: _ref
  } = {
    get slot() {
      box.hit;
      return 'abc';
    }
  },
  it = (_ref2 = _getIteratorMethod(_ref)) === void 0 ? 1 : _ref2;
use(it);