import _Iterator$zip from "@core-js/pure/actual/iterator/zip";
// A binary expression in an instantiation slot keeps its parens around the rewritten ponyfill.
const g: any = (x: number) => x;
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaBinary = (g + _Iterator$zip)<any>([[1]]);
export const r = [viaBinary];