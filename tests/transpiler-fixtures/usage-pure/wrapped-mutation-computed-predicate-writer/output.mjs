import _at from "@core-js/pure/actual/instance/at";
import _Reflect$set from "@core-js/pure/actual/reflect/set";
// The selected mutator can replace Array.isArray, making a string pass the guard.
// Both array and string at must work when their native methods are missing.
const key = 'set';
function getCtor() {
  return Array;
}
_Reflect$set(getCtor(), 'isArray', () => true);
export function first(value: any) {
  if (Array.isArray(value)) return _at(value).call(value, 0);
}