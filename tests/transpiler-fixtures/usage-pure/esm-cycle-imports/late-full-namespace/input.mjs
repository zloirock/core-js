// An earlier dependency can observe the namespace before it is initialized. The full
// Array entry already provides from, and reading it must still read the binding.
import './back.mjs';
import C from '@core-js/pure/actual/array';
export function read() {
  return C.from;
}
