// receiver's type alias substitution (`T = string`) reaches the callback parameter's annotation.
// reading `items[0].at(0)` directly observes `string` (`_atMaybeString`) rather than raw `T`.
type Holder<T> = { use(callback: (item: T[]) => void): void };
declare const h: Holder<string>;
h.use(items => { items[0].at(0); });
