// Comments containing method-shaped text stay intact both between statements
// and inside the replaced call range.
// arr.at(0) here is just text in the comment
const a = arr.at(/* arr.at(0) */ -1);
/* arr.at(...) inside a block comment */
const b = arr.findLast(/* arr.findLast(p) */ p);
