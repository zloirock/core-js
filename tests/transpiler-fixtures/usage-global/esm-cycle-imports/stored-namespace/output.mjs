// Assign the imported constructor to the caller's slot before destructuring it.
// The two reads stay on that pure constructor and introduce no global patches.
import './back.mjs';
import C from '@core-js/pure/actual/map/constructor';
export function read(box) {
  const {
    groupBy,
    other
  } = box.held = C;
  return [groupBy, other];
}