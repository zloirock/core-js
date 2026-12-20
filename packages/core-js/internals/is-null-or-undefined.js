'use strict';
// Minifiers can fold `it === null || it === undefined` into `it == null`,
// which also matches `document.all`. A switch keeps the comparisons strict.
// https://tc39.es/ecma262/#sec-islooselyequal
module.exports = function (it) {
  switch (it) {
    case null:
    case undefined:
      return true;
  }
  return false;
};
