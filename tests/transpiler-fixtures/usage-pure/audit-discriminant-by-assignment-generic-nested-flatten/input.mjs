// Narrow-by-assignment over a nested generic union `Outer<string> = Inner<string> | null` with an
// opaque `data` property: `kind: 'a'` narrows `w!.data` to `string[]` (`_atMaybeArray`) and
// carries `T = string` into `w!.data[0].includes('x')` (`_includesMaybeString`).
type Inner<T> = { kind: 'a'; data: T[] } | { kind: 'b'; data: T };
type Outer<T> = Inner<T> | null;
declare const init: Outer<string>;
declare const opaque: any;
let w: Outer<string> = init;
w = { kind: 'a', data: opaque };
w!.data.at(0);
w!.data[0].includes('x');
