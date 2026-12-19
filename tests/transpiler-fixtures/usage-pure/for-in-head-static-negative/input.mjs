// A `for-in` head overwrites `value` with string keys when the loop runs, so `value.fromAsync`
// cannot substitute unconditionally and emits a runtime identity guard against `Array`.
let value = Array;
for (value in { a: 1 }) { break; }
value.fromAsync([4]);
