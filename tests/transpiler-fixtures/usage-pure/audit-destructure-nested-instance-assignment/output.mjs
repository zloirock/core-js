import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
// A nested instance method in a statement-level destructuring assignment collapses directly to
// `m = _flatMaybeArray(arr)` without retaining the wrapper destructure.
const arr = [1, [2]];
let m;
m = _flatMaybeArray(arr);