import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// A member expression in an instantiation slot stays bare once rewritten to its ponyfill.
const g: any = (x: number) => x;
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaMember = _Map$groupBy<any>([], g);
export const r = [viaMember];