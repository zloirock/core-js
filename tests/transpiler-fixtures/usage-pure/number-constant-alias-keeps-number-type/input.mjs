// An aliased Number constant keeps its number return type after pure substitution, so toString().at(0)
// narrows to string/instance/at instead of falling back to generic instance/at.
const max = Number.MAX_SAFE_INTEGER;
export const digit = max.toString().at(0);
