// Static generic method on `declare class` threads its explicit call-site type argument `<string>`
// into the return type `T[]`, narrowing `r[0].at(0)` to `_atMaybeString`.
declare class Box {
  static make<T>(): T[];
}
const r = Box.make<string>();
r[0].at(0);
