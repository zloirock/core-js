// The outer loop yields the row, but destructuring runs its own iterator.
// The yielded array needs at even though the row stores a string.
const row = ['abc'];
row[Symbol.iterator] = function * () { yield [7]; };
for (const [value] of [row]) use(value.at(0));
