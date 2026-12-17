// The iterator belongs to the source even when the pattern reads another name.
const row = ['abc', [0]];
const alias = row;
row[Symbol.iterator] = function * () {
  yield 'xyz';
  yield [1];
};
let first, at, result;
result = ([first, { at }] = alias);
use(first, at, result === row);
