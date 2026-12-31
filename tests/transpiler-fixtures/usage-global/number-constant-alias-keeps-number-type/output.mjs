import "core-js/modules/es.number.max-safe-integer";
import "core-js/modules/es.string.at";
// An aliased Number constant keeps its number return type, so toString().at(0) injects only
// es.number.max-safe-integer and es.string.at without generic array or object toString modules.
const max = Number.MAX_SAFE_INTEGER;
export const digit = max.toString().at(0);