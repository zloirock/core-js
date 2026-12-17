// Opening the inner binding must account for its own iterator write.
// It produces an array where the literal alone would suggest a string.
const inner = ['abc'];
inner[Symbol.iterator] = function * () { yield [7]; };
const [[value]] = [inner];
use(value.at(0));
