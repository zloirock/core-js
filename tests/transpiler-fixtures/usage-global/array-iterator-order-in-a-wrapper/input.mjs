// An own iterator sees the method assigned before the next value.
const log = [];
let method, tail;
const row = [{ at() { return 7; } }, 0];
row[Symbol.iterator] = function * () {
  yield { at() { return 7; } };
  log.push(typeof method);
  yield 9;
};
({ w: [{ at: method }, tail] } = { w: row });
use([method(), tail, log]);
