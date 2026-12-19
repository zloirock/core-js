// A live reassignment or an undecided branch prevents folding the key to the iterator helper.
let laterWrite;
if (typeof Symbol != 'undefined') laterWrite = Symbol.iterator;
export const readBeforeLiveWrite = receiver => receiver[laterWrite];
if (flag) laterWrite = 'values';
let undecided;
if (flag) undecided = 'values';
else undecided = Symbol.iterator;
export const readUndecided = receiver => receiver[undecided];
