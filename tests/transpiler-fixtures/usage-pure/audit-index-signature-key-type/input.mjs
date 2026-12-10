// Mixed `[k: number]: string; [k: string]: number[]` index signatures: string key `m["x"]`
// selects the string signature (`_atMaybeArray`), while numeric key `m[0]` selects the number
// signature (`_includesMaybeString`).
interface M {
  // @ts-expect-error an index signature tsc refuses is the shape under test
  [k: number]: string;
  [k: string]: number[];
}
declare const m: M;
const a = m["x"].at(0);
const b = m[0].includes('x');
export { a, b };
