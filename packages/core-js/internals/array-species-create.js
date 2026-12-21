'use strict';
var arraySpeciesConstructor = require('../internals/array-species-constructor');

var $Array = Array;

// `ArraySpeciesCreate` abstract operation
// https://tc39.es/ecma262/#sec-arrayspeciescreate
module.exports = function (originalArray, length) {
  var C = arraySpeciesConstructor(originalArray);
  // V8 3.19.13 (NodeJS 0.11.3) can skip a constructor after repeated calls to Array at the same `new` site
  // https://github.com/v8/v8/commit/5b2c1a50d9d04167c8c83855365e86720ee4f3b6
  return C === $Array ? $Array(length) : new C(length);
};
