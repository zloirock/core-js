// Interface with a computed `[Symbol.iterator]` member: passthrough `{ [K in keyof I]: I[K] }`
// preserves `items` (`_includesMaybeArray`), while key enumeration (`as K`) bails safely to
// generic `_at` on the computed symbol key.
interface I {
  [Symbol.iterator]: () => Iterator<number>;
  items: number[];
}
type Pass = { [K in keyof I]: I[K] };
type Enum = { [K in keyof I as K]: I[K] };
declare const p: Pass;
declare const e: Enum;
p.items.includes(1);
e.items.at(0);
