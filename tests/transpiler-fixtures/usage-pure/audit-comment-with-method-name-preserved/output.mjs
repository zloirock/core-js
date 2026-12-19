import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _at from "@core-js/pure/actual/instance/at";
// Comments containing method-shaped text stay intact both between statements
// and inside the replaced call range.
// arr.at(0) here is just text in the comment
const a = _at(arr).call(arr, /* arr.at(0) */-1);
/* arr.at(...) inside a block comment */
const b = (_findLastMaybeArray(arr) || 0).call(arr, /* arr.findLast(p) */p);