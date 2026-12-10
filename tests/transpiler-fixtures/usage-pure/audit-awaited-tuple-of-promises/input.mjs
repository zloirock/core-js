// `Awaited<T>` unwraps only thenables, so `Awaited<[Promise<number[]>, Promise<string[]>]>` keeps its
// elements as `Promise<...>` rather than unwrapping them to `number[]`. Because `Promise` has no
// `.at` or `.findLast`, both calls stay unpolyfilled (neither `_atMaybeArray` nor generic `_at`).
async function tupleAwait() {
  type Pair = Awaited<[Promise<number[]>, Promise<string[]>]>;
  // @ts-expect-error a declaration inside a body, which tsc refuses, gives the row a value of a local type
  declare const p: Pair;
  const item = p[0];
  // @ts-expect-error the member read is the probe, and the right answer is a type without it
  item.at(0);
  // @ts-expect-error the member read is the probe, and the right answer is a type without it
  item.findLast(x => true);
}
tupleAwait();
