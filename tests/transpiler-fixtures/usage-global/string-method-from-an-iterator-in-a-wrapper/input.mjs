// Replacing the iterator must not drop the method needed on its yielded string.
const row = ['abc', 0];
row[Symbol.iterator] = function * () {
  yield 'xyz';
  yield 7;
};
let method, tail;
({ w: [{ at: method }, tail] } = { w: row });
use(method.call('xyz', 1), tail);
