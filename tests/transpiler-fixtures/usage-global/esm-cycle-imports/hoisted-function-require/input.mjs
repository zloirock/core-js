// The global patch loads once at module scope. A parameter named require in an exported
// function does not change how the patch is loaded or the native method is read.
import './back.mjs';
export function read(require, value = Array.from) {
  return value;
}
export const later = Array.from;
