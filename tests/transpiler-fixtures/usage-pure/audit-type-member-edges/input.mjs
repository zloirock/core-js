// Type-member edges: a conditional selects the picked branch (`string` -> `_atMaybeString`, not
// `number[]` or generic `_at`); an empty-string key is a valid static name (`_includesMaybeArray`);
// reading a getter keeps its return narrow (`_atMaybeArray`), while calling a getter as a method is
// not callable and falls back to generic `_at`.
type P<X> = X extends string ? string : number[];
declare const v: P<'a'>;
v.at(0);
declare const obj: { '': string[] };
obj[''].includes('a');
interface I { get items(): number[] }
declare const i: I;
i.items.at(2);
// @ts-expect-error calling a getter as a method is the probe under test
i.items().at(3);
