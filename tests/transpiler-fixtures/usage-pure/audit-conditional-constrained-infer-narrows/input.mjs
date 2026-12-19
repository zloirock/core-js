// Constrained `infer U extends { v: unknown }` threads the concrete element `{ v: string }` rather
// than degrading to its constraint, narrowing `c.v.at(0)` to `_atMaybeString`.
type Cond<T> = T extends Array<infer U extends { v: unknown }> ? U : never;
export function f(c: Cond<Array<{ v: string }>>) {
  return c.v.at(0);
}
