import _Array$of from "@core-js/pure/actual/array/of";
// A conditional expression in an instantiation slot keeps its parens around the rewritten ponyfill.
const g: any = (x: number) => x;
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaConditional = (g ? _Array$of : g)<any>(1);
export const r = [viaConditional];