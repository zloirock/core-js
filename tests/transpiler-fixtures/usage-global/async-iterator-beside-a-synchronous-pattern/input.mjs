// The synchronous pattern still selects an array from the first position.
const row = [[7], 0];
row[Symbol.asyncIterator] = async function * () { yield [9]; };
let method, tail;
({ w: [{ at: method }, tail] } = { w: row });
use(method, tail);
