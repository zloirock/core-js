// `pick<K extends keyof Items>(k: K): Items[K]` called with heterogeneous property types:
// arg-literal substitution resolves `pick('a')` to `string[]` (`_atMaybeArray`) and `pick('b')`
// to `string` (`_includesMaybeString`), rather than collapsing to `Items[keyof Items]`.
type Items = { a: string[]; b: string };
declare function pick<K extends keyof Items>(k: K): Items[K];
pick('a').at(0);
pick('b').includes('x');
