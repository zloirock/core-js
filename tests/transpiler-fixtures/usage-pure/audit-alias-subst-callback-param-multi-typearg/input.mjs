// receiver alias has two type-args; each callback parameter slot narrows independently through
// the deep subst (`T = number[]` -> `_atMaybeArray`, `U = string` -> `_includesMaybeString`).
type Holder<T, U> = { use(cb: (a: T, b: U) => void): void };
declare const h: Holder<number[], string>;
h.use((a, b) => { a.at(0); b.includes('x'); });
