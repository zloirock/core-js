// A dominating whole-binding reassign supplies the new element type (`string`), overriding the initial array element.
let replaced = [[1], [2]];
replaced = ['09'];
export const viaWholeReassign = replaced[0].at(0);
