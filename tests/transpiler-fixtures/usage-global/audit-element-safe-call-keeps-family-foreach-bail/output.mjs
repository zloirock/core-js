import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// An external `forEach` callback receives the source array and can mutate elements,
// widening `scanned[0].at(1)` to both `es.array.at` and `es.string.at`.
const scanned = [[1], [2]];
scanned.forEach(f);
export const viaSafeCall = scanned[0].at(1);