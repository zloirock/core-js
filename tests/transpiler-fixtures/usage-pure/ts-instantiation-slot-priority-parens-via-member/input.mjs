// A member expression in an instantiation slot stays bare once rewritten to its ponyfill.
const g: any = (x: number) => x;
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaMember = ((Map.groupBy)<any>)([], g);
export const r = [viaMember];
