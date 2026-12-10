// Computed-string-literal write `shadowed['pick'] = ...` shadows the method `pick` later read via
// non-computed access (`shadowed.pick()`), degrading its return narrowing to generic `_at`; a
// computed write to a different key (`untouched['other']`) on a separate class leaves
// `untouched.pick().includes(1)` narrowed to `_includesMaybeArray`.
class Shadowed {
  pick() { return [1, 2, 3]; }
}
const shadowed = new Shadowed();
shadowed['pick'] = () => 'zz';
export const degraded = shadowed.pick().at(0);
class Untouched {
  pick() { return [1, 2, 3]; }
}
const untouched = new Untouched();
untouched['other'] = () => 'zz';
export const narrowed = untouched.pick().includes(1);
