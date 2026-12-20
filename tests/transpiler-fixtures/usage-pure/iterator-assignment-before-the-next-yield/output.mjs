import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// The second step observes the method assigned by the first step.
const box = {
  rows: [[7], 0]
};
let method, tail;
box.rows[_Symbol$iterator] = function* () {
  yield {
    at: () => 99
  };
  use(typeof method);
  yield 1;
};
({
  rows: [{
    at: method
  }, tail]
} = box);
use(method, tail);