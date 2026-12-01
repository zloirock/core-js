// Read the late Map binding before evaluating the key. An undefined default still runs
// mark before throwing. Once initialized, the narrow entry needs a separate groupBy.
import './back.mjs';
import C from '@core-js/pure/actual/map/constructor';
export function read(mark) {
  return C[(mark(), 'groupBy')];
}
