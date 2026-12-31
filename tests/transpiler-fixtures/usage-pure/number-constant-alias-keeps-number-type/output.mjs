import _Number$MAX_SAFE_INTEGER from "@core-js/pure/actual/number/max-safe-integer";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref;
// An aliased Number constant keeps its number return type after pure substitution, so toString().at(0)
// narrows to string/instance/at instead of falling back to generic instance/at.
const max = _Number$MAX_SAFE_INTEGER;
export const digit = _atMaybeString(_ref = max.toString()).call(_ref, 0);