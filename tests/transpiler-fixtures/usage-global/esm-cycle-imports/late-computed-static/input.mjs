// A computed read on an authored pure Map import does not patch global Map.
// Evaluation of the key stays at the property access.
import './back.mjs';
import C from '@core-js/pure/actual/map/constructor';
export function read(mark) {
  return C[(mark(), 'groupBy')];
}
