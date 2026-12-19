import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Iterator from "@core-js/pure/actual/iterator/constructor";
import _Iterator$from from "@core-js/pure/actual/iterator/from";
import _Map from "@core-js/pure/actual/map/constructor";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
import _Promise from "@core-js/pure/actual/promise/constructor";
import _Promise$try from "@core-js/pure/actual/promise/try";
// a ctor-alias write nested in an EXPRESSION CONTAINER (a conditional branch, a logical
// short-circuit, an expression-body arrow) runs on one path / an unknown call, so the
// static narrow is refused and the member read gets the RUNTIME ctor guard - the value swap
// still lands wherever the native write would, so the imports stay live (no dead guard)
let M;
Math.random() > 2 ? (M = _Map, _globalThis) : 0;
export const viaTernary = (M === _Map ? _Map$groupBy : M.groupBy.bind(M))([1, 2], x => x);
let I;
Math.random() > 2 && (I = _Iterator, _globalThis);
export const viaLogical = (I === _Iterator ? _Iterator$from : I.from.bind(I))([1, 2]);
let P;
const assign = () => (P = _Promise, _globalThis);
assign();
export const viaArrowBody = P === _Promise ? _Promise$try(() => 1) : P.try(() => 1);
// Only assign() writes P. The grouped literal key keeps the same receiver on both parsers.
export const viaBlockCallback = (P === _Promise ? _Promise$try : P['try'].bind(P))(() => {
  const values = [1, 2, 3];
  return values[0] + values[1] + values[2];
});

// an UNCONDITIONAL statement-level write stays trusted and the read folds DIRECTLY (no guard)
// - the boundary that separates a refused container from a passing one
let A;
({
  Array: A
} = _globalThis);
export const viaStatement = _Array$from([1, 2, 3]);