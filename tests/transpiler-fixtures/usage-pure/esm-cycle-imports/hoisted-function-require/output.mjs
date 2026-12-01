var _Array$from = _loadArray$from();
// An eager dependency can call read before the module body starts. Early and late reads
// share one require outside the function, even when its parameter shadows require.
import './back.mjs';
export function read(require, value = _loadArray$from()) {
  return value;
}
export const later = _Array$from;
function _loadArray$from() {
  var value = require("@core-js/pure/actual/array/from");
  _loadArray$from = function () {
    return value;
  };
  return value;
}