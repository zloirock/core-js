import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map/constructor";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
import _Promise from "@core-js/pure/actual/promise/constructor";
import _Promise$try from "@core-js/pure/actual/promise/try";
// A write under a conditional expression container (ternary branch, logical operand, or arrow body)
// refuses unconditional static folding and emits runtime constructor identity guards, while
// test-position and sequence writes keep unconditional static folding.
function viaTernary(c) {
  let M;
  c ? (M = _Map, _globalThis) : 0;
  return typeof (M === _Map ? _Map$groupBy : M.groupBy);
}
function viaLogical(c) {
  let P;
  c && (P = _Promise, _globalThis);
  return typeof (P === _Promise ? _Promise$try : P.try);
}
let O;
const w = () => ({
  Object: O
} = _globalThis);
export const lazy = [w, observe(() => typeof (O === Object ? _Object$fromEntries : O.fromEntries))];
let T;
(T = _Map, _globalThis) ? 1 : 2;
export const test = typeof _Map$groupBy;
let Q;
Q = _Promise;
export const seq = typeof _Promise$try;
function observe(read) {
  try {
    return read();
  } catch (error) {
    if (error instanceof TypeError) return 'TypeError';
    throw error;
  }
}
export const r = [viaTernary(true), observe(() => viaTernary(false)), viaLogical(true), observe(() => viaLogical(false))];