// `Extract<A, B>` and `Exclude<A, B>` on primitive / mixed unions placed in receiver position:
// `Extract<string | number, string>` narrows to `string` (`_atMaybeString`), and
// `Exclude<string | number[], string>` narrows to `number[]` (`_includesMaybeArray`).
type Str = Extract<string | number, string>;
type Nums = Exclude<string | number[], string>;
declare const t: Str;
declare const a: Nums;
t.at(0);
a.includes(1);
