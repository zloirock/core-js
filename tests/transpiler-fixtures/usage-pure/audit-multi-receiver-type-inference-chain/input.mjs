// Three Array narrowing mechanics in one function using polymorphic methods (`.at`, `.includes`)
// so dropping any one source (TS annotation, `Array.isArray` guard, `Array.from` return type)
// visibly degrades its helper from `array/instance/*` to generic `instance/*`.
function aggregate(typed: number[], maybe: unknown, raw: Iterable<number>) {
  if (!Array.isArray(maybe)) return null;
  const fromTyped = typed.at(0);
  const fromGuard = maybe.includes(1);
  const fromIter = Array.from(raw).at(-1);
  return [fromTyped, fromGuard, fromIter];
}
export { aggregate };
