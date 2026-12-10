import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _withMaybeArray from "@core-js/pure/actual/array/instance/with";
// Inline spread `[[2]]` overrides the string default so `.with` and `.at` narrow to Array.
const [viaPresent = 'ab'] = [...[[2]]];
_withMaybeArray(viaPresent).call(viaPresent, 0, 1);
_atMaybeArray(viaPresent).call(viaPresent, 0);
export { viaPresent };