import _Array$fromAsync from "@core-js/pure/actual/array/from-async";
// A `for-in` head overwrites `value` with string keys when the loop runs, so `value.fromAsync`
// cannot substitute unconditionally and emits a runtime identity guard against `Array`.
let value = Array;
for (value in {
  a: 1
}) {
  break;
}
(value === Array ? _Array$fromAsync : value.fromAsync.bind(value))([4]);