// The unwritten alias of Array supplies from. Its returned array selects the array helpers for findLast, at
// and includes.
let A = Array;
const { from } = A;
const arr = from('hi');
arr.findLast(c => c);
arr.at(-1);
arr.includes('h');
