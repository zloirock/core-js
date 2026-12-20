// The array iterator supplies an array in place of the literal string.
// The method read cannot rely on the string family alone.
const source = ['abc'];
source[Symbol.iterator] = function * () { yield [7]; };
const [value] = source;
use(value.at(0));
