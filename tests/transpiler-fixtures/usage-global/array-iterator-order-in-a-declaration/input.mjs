// An own iterator sees the method initialized before the next value.
const log = [];
const row = [[7], 0];
row[Symbol.iterator] = function * () {
  yield { at() { return 7; } };
  log.push(typeof method);
  yield 9;
};
const [{ at: method }, tail] = row;
use([method(), tail, log]);
