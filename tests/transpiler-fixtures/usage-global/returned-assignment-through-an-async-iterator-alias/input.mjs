// Only the async iterator changes. The synchronous pattern can still read the array directly.
const row = ['abc', [0]];
const [alias] = [row];
row[Symbol.asyncIterator] = async function * () {
  yield 'xyz';
  yield [1];
};
let first, at, result;
result = ([first, { at }] = alias);
use(first, at, result === row);
