// A missing array selects the string fallback, so either receiver can reach at.
export function first(values) {
  const items = values ? [1, 2] : null;
  const copy = items?.slice();
  Object.freeze(copy);
  return (copy ?? 'abc').at(0);
}
