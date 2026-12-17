import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
var _ref, _ref2, _ref3;
// A string key named Symbol.iterator keeps ordinary array iteration.
const log = [];
let method, tail;
const row = [[7], 0];
row['Symbol.iterator'] = function* () {
  yield {
    at() {
      return 7;
    }
  };
  _pushMaybeArray(log).call(log, typeof method);
  yield 9;
};
({
  w: _ref
} = {
  w: row
});
[_ref2, _ref3] = _ref, method = _atMaybeArray(_ref2), tail = _ref3;
use([typeof method, tail, log]);