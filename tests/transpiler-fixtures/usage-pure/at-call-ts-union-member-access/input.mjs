// Without narrowing, accessing `x.val` on a union where one branch lacks `val` falls back to generic `_at`.
// The `x.kind === 'a'` discriminant guard selects the `'a'` branch and narrows `x.val.at(0)` to `_atMaybeArray`.
type X = { kind: 'a'; val: string[] } | { kind: 'b' };
function f(x: X) {
  if (x.kind === 'a') return x.val.at(0);
}
