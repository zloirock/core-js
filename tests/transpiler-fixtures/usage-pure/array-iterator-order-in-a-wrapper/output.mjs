import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// An own iterator sees the method assigned before the next value.
const log = [];
let method, tail;
const row = [{
  at() {
    return 7;
  }
}, 0];
row[_Symbol$iterator] = function* () {
  yield {
    at() {
      return 7;
    }
  };
  _pushMaybeArray(log).call(log, typeof method);
  yield 9;
};
({
  w: [{
    at: method
  }, tail]
} = {
  w: row
});
use([method(), tail, log]);