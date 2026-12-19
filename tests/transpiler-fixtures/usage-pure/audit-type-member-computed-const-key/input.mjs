// A type-literal member keyed by a computed const names the folded key, whether bound as a value
// init, a string-literal type (`declare const k: "cols"`), or a parenthesized literal type (`("flag")`).
// Every line uses a distinct multi-family method so losing any key narrows back to generic dispatch.
const arrKey = "rows";
declare const colKey: "cols";
declare const flagKey: ("flag");
type Grid = { [arrKey]: number[]; [colKey]: number[]; [flagKey]: number[][]; label: string; };
declare const g: Grid;
export const r1 = g.rows.at(0);
export const r2 = g.cols.includes(1);
export const r3 = g.flag.entries();
