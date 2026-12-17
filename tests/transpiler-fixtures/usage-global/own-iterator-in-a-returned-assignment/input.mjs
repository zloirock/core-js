// The result is the array itself. Keep iteration for the pattern when Babel lowers it.
const row = ['abc', 0];
row[Symbol.iterator] = function * () {
  yield 'xyz';
  yield [1];
};
let first, at, result;
result = ([first, { at }] = row);
use(first, at, result === row);
