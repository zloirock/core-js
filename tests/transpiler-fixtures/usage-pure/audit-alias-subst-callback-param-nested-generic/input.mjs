// outer alias's typearg (`U = string`) flows through an inner generic `Pair<T>` into the callback param.
// reading `p.items[0].at(0)` directly observes the substituted element type (`_atMaybeString`).
type Pair<T> = { items: T[] };
type Holder<U> = { use(cb: (p: Pair<U>) => void): void };
declare const h: Holder<string>;
h.use(p => { p.items[0].at(0); });
