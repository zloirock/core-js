// Write the original namespace to the supplied object once. Before initialization the
// fallback supplies both properties. Later, only groupBy comes from a separate entry.
import './back.mjs';
import C from '@core-js/pure/actual/map/constructor';
export function read(box, fallback) {
  const { groupBy, other } = (box.held = C) ?? fallback;
  return [groupBy, other];
}
