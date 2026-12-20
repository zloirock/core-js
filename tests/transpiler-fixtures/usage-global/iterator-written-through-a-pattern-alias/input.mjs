// A write through the extracted alias changes which values the iterator yields.
const row = ['abc', [0]];
const [alias] = [row];
alias[Symbol.iterator] = function * () {
  yield 'xyz';
  yield [1];
};
let first, at, result;
result = ([first, { at }] = alias);
use(first, at, result === row);
