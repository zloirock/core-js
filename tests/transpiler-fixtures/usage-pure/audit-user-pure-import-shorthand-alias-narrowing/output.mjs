import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _entriesMaybeArray from "@core-js/pure/actual/array/instance/entries";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// User-imported `_Array$from` (matching the plugin shorthand) registers as an `Array.from` alias,
// so its return narrows to Array across multi-family instance methods (`at`, `includes`, `entries`).
import _Array$from from '@core-js/pure/actual/array/from';
const xs = _Array$from('abc');
_atMaybeArray(xs).call(xs, 0);
_includesMaybeArray(xs).call(xs, 'a');
_entriesMaybeArray(xs).call(xs);