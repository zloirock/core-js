// A `for-in` head overwrites `value` with string keys when the loop runs, while usage-global
// conservatively keeps `es.array.from-async` for the zero-iteration path.
let value = Array;
for (value in { a: 1 }) { break; }
value.fromAsync([4]);
