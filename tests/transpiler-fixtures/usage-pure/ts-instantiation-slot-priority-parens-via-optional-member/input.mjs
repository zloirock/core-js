// An optional member expression in an instantiation slot keeps its parens.
const g: any = (x: number) => x;
const o: any = { m: g };
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaOptionalMember = ((o?.m)<any>)(1);
export const r = [viaOptionalMember];
