import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _getIterator from "@core-js/pure/actual/get-iterator";
import _at from "@core-js/pure/actual/instance/at";
import _map from "@core-js/pure/actual/iterator/map";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// An own iterator sees the method initialized before the next value.
const log = [];
const row = [[7], 0];
row[_Symbol$iterator] = function* () {
  yield {
    at() {
      return 7;
    }
  };
  (_pushMaybeArray(log) || 0).call(log, typeof method);
  yield 9;
};
const _ref3 = _map(_getIterator(row), (_ref, _ref2) => _ref2 === 0 ? {
  at: _at(_ref)
} : _ref);
const _ref4 = _ref3.next();
const {
  at: method
} = _ref4.done ? void 0 : _ref4.value;
const [tail] = _ref3;
use([method(), tail, log]);