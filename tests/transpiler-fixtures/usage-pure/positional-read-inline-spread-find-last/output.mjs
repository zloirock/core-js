import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
// Call-site inline spread overrides the string default with an Array so `.findLast` and `.at` narrow to Array.
function dfl(a = 'ab') {
  return a;
}
const viaDefaultOverridden = dfl(...[[2]]);
(_findLastMaybeArray(viaDefaultOverridden) || 0).call(viaDefaultOverridden, Boolean);
_atMaybeArray(viaDefaultOverridden).call(viaDefaultOverridden, 0);
export { viaDefaultOverridden };