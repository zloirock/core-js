'use strict';
var wellKnownSymbol = require('../internals/well-known-symbol');

var MATCH = wellKnownSymbol('match');

module.exports = function (METHOD_NAME) {
  var regexp = /./;
  var object = {};
  try {
    '/./'[METHOD_NAME](regexp);
    return false;
  } catch (error1) { /* empty */ }
  try {
    regexp[MATCH] = false;
    if (!'/./'[METHOD_NAME](regexp)) return false;
    // Rhino <= 1.9.3 ignores `Symbol.match` on ordinary objects.
    object[MATCH] = true;
  } catch (error2) {
    return false;
  }
  try {
    '/./'[METHOD_NAME](object);
    return false;
  } catch (error3) {
    return true;
  }
};
