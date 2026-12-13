// Dynamic literal slots (getter, unknown computed key, trailing spread) bail or guard at runtime.
export function accessorBails() {
  const ns = { get R() { return Set; } };
  const { R: { union } } = ns;
  return union;
}
export function dynamicBails(o) {
  const ns = { P: Array, [o.k]: Iterator };
  const { P: { from } } = ns;
  return from([1, 2]);
}
export function spreadBails(extra) {
  const ns = { Q: Map, ...extra };
  const { Q: { groupBy } } = ns;
  return groupBy([], x => x);
}
