// A non-null assertion on a static in an instantiation slot stays bare once rewritten to its ponyfill.
const g: any = (x: number) => x;
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaNonNull = ((Promise.try!)<any>)(g);
export const r = [viaNonNull];
