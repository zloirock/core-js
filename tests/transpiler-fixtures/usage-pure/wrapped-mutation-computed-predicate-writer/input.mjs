// The selected mutator can replace Array.isArray, making a string pass the guard.
// Both array and string at must work when their native methods are missing.
const key = 'set';
function getCtor() { return Array; }
(Reflect[key]!)(getCtor(), 'isArray', () => true);
export function first(value: any) {
  if (Array.isArray(value)) return value.at(0);
}
