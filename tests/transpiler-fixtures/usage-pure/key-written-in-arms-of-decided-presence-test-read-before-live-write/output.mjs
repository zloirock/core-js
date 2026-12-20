import _Symbol from "@core-js/pure/actual/symbol/constructor";
import _Symbol$iterator from "@core-js/pure/actual/symbol/iterator";
// A live reassignment or an undecided branch prevents folding the key to the iterator helper.
let laterWrite;
if (typeof _Symbol != 'undefined') laterWrite = _Symbol$iterator;
export const readBeforeLiveWrite = receiver => receiver[laterWrite];
if (flag) laterWrite = 'values';
let undecided;
if (flag) undecided = 'values';else undecided = _Symbol$iterator;
export const readUndecided = receiver => receiver[undecided];