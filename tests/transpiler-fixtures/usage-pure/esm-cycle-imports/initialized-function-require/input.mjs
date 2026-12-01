// An exported arrow is initialized in the module body. A side-effect import alone
// does not require lazy loading of the pure method used by the arrow.
import './back.mjs';
export const read = () => Array.from;
