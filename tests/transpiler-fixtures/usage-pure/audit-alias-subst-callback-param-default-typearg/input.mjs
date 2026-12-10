// receiver alias instantiated without explicit type-arg falls back to the declared default (`T = string`).
// reading `items[0].at(0)` observes the substituted default element type (`_atMaybeString`).
type Holder<T = string> = { use(cb: (items: T[]) => void): void };
declare const h: Holder;
h.use(items => { items[0].at(0); });
