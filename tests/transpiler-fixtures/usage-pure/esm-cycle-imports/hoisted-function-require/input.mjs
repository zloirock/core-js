// An eager dependency can call read before the module body starts. Early and late reads
// share one require outside the function, even when its parameter shadows require.
import './back.mjs';
export function read(require, value = Array.from) {
  return value;
}
export const later = Array.from;
