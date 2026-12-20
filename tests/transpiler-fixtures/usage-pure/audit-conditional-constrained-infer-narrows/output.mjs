import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// Constrained `infer U extends { v: unknown }` threads the concrete element `{ v: string }` rather
// than degrading to its constraint, narrowing `c.v.at(0)` to `_atMaybeString`.
type Cond<T> = T extends Array<infer U extends {
  v: unknown;
}> ? U : never;
export function f(c: Cond<Array<{
  v: string;
}>>) {
  var _ref;
  return _atMaybeString(_ref = c.v).call(_ref, 0);
}