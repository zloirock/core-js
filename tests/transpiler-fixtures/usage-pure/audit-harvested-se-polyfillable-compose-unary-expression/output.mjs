import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
import _Object$groupBy from "@core-js/pure/actual/object/group-by";
import _Object$values from "@core-js/pure/actual/object/values";
import _Symbol$asyncIterator from "@core-js/pure/actual/symbol/async-iterator";
import _Symbol from "@core-js/pure/actual/symbol/constructor";
import _Symbol$for from "@core-js/pure/actual/symbol/for";
// Harvested side effects inside sequence/key prefixes still compose their own polyfill rewrites.
let a3;
function nf() {
  return _globalThis;
}
a3 = _Object$values({
  w: 2
});
const asyncIterator = _Symbol$asyncIterator;
export const r4 = [typeof asyncIterator, a3.length];
let a4;
a4 = _Object$fromEntries([['z', 3]]);
const from = _Array$from;
export const r5 = [typeof from, a4.z];
let a5;
(a5 = _Array$from('ab'), _globalThis).Number;
const isInteger = _Number$isInteger;
export const r6 = [typeof isInteger, a5.length];
let a6;
a6 = _Object$groupBy([1, 2], v => v % 2), _Symbol;
const symFor = _Symbol$for;
export const r7 = [typeof symFor];