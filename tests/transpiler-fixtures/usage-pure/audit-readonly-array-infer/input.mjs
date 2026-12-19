// `ElementOf<T> = T extends ReadonlyArray<infer U> ? U : never` extracts the element type `string`
// from `readonly string[]`, so `wrap(['a', 'b', 'c'])[0].at(0)` narrows to `_atMaybeString`
// (proving `U` resolved to `string`, not just the outer array wrapper).
type ElementOf<T> = T extends ReadonlyArray<infer U> ? U : never;
function wrap<T extends readonly string[]>(x: T): ElementOf<T>[] {
  // @ts-expect-error a return the annotation does not admit is the shape under test
  return x.slice();
}
wrap(['a', 'b', 'c'])[0].at(0);
