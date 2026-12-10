import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _toSortedMaybeArray from "@core-js/pure/actual/array/instance/to-sorted";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// Inline spread `[undefined, 'ab']` takes the Array default for slot 0 (`.toSorted`/`.at`) and String for slot 1 (`.includes`).
const [viaPresence = [1], viaPresent = [1]] = [...[undefined, 'ab']];
_toSortedMaybeArray(viaPresence).call(viaPresence);
_atMaybeArray(viaPresence).call(viaPresence, 0);
_includesMaybeString(viaPresent).call(viaPresent, 'a');
export { viaPresence, viaPresent };