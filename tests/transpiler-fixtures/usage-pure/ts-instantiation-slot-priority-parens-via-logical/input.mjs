// A logical expression in an instantiation slot keeps its parens around the rewritten ponyfill.
const g: any = (x: number) => x;
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaLogical = ((g || Object.groupBy)<any>)([], g);
export const r = [viaLogical];
