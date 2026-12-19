// When the narrow Map entry is the first dependency, it is ready before the back-edge
// can call read. Only the key effect and the separate static method are needed.
import C from '@core-js/pure/actual/map/constructor';
import './back.mjs';
export function read(mark) {
  return C[(mark(), 'groupBy')];
}
