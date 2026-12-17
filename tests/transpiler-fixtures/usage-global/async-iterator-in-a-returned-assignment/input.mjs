// An asynchronous iterator does not change the synchronous reads in this assignment.
const row = ['abc', [0]];
row[Symbol.asyncIterator] = async function * () {
  yield 'xyz';
  yield [1];
};
let first, at, result;
result = ([first, { at }] = row);
use(first, at, result === row);
