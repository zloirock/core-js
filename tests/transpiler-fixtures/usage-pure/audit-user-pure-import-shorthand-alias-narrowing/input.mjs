// User-imported `_Array$from` (matching the plugin shorthand) registers as an `Array.from` alias,
// so its return narrows to Array across multi-family instance methods (`at`, `includes`, `entries`).
import _Array$from from '@core-js/pure/actual/array/from';
const xs = _Array$from('abc');
xs.at(0);
xs.includes('a');
xs.entries();
