import _globalThis from "@core-js/pure/actual/global-this";
import _Iterator from "@core-js/pure/actual/iterator/constructor";
import _Iterator$from from "@core-js/pure/actual/iterator/from";
import _Promise from "@core-js/pure/actual/promise/constructor";
import _Promise$try from "@core-js/pure/actual/promise/try";
// A spread BEFORE an array-wrap slot shifts every later runtime position, so the pattern slot no longer pairs with the literal
// init element at the same index - the binding may land on any spread element instead.
let tail = [{}, {}];
// deep array-wrap layers: the spread shifts the INNER level, so the later Iterator.from takes a runtime guard
const [[i0, {
  Iterator: I
}]] = [[...tail, _globalThis]];
export const viaDeepSpread = (I === _Iterator ? _Iterator$from : I.from.bind(I))([0, 3]);
// the ASSIGNMENT form pairs the same way: a spread-shifted slot takes the runtime guard on Promise.try
let ax, AM;
[ax, {
  Promise: AM
}] = [...tail, _globalThis];
export const viaAssign = (AM === _Promise ? _Promise$try : AM.try.bind(AM))(() => 1);