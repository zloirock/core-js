import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// A logical expression in an instantiation slot keeps its parens around the rewritten ponyfill.
const g: any = (x: number) => x;
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaLogical = (g || _Object$groupBy)<any>([], g);
export const r = [viaLogical];