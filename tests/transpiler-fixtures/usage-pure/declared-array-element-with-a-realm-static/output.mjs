import _at from "@core-js/pure/actual/instance/at";
import _Promise$all from "@core-js/pure/actual/promise/all";
var _ref4;
// A leaf fallback keeps this declaration on the capture path.
// Preserve the sibling read without requiring native Promise.
const [,] = [window],
  _ref3 = (_ref => {
    return {} = _ref, {
      get data() {
        return _ref.data;
      },
      Promise: {
        all: _Promise$all
      }
    };
  })(window),
  {
    data: _ref2 = []
  } = _ref3,
  at = (_ref4 = _at(_ref2)) === void 0 ? 1 : _ref4,
  {
    Promise: _unused
  } = _ref3,
  all = _Promise$all;
use(at, all);