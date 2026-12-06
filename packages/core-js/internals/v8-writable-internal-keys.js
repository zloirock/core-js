'use strict';
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var wellKnownSymbol = require('../internals/well-known-symbol');

// V8 6.1 - 15.3 tests integrity levels without `writable` of its internal properties: `length` of arrays,
// `prototype` of functions, `stack` of errors and `@@iterator` of `arguments`, https://issues.chromium.org/issues/541491578
var KEYS = ['length', 'prototype', 'stack', wellKnownSymbol('iterator')];

// such keys of `it` that are writable own data properties
module.exports = function (it) {
  var result = [];
  for (var i = 0; i < KEYS.length; i++) {
    var descriptor = null;
    // a failed read, like formatting of a broken `stack`, keeps the native answer
    try {
      descriptor = getOwnPropertyDescriptor(it, KEYS[i]);
    } catch (error) { /* empty */ }
    if (descriptor && descriptor.writable) result[result.length] = KEYS[i];
  }
  return result;
};
