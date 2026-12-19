// A string key named Symbol.iterator keeps ordinary array iteration.
const log = [];
let method, tail;
const row = [[7], 0];
row['Symbol.iterator'] = function * () {
  yield { at() { return 7; } };
  log.push(typeof method);
  yield 9;
};
({ w: [{ at: method }, tail] } = { w: row });
use([typeof method, tail, log]);
