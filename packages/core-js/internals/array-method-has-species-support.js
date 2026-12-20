'use strict';
var fails = require('../internals/fails');
var wellKnownSymbol = require('../internals/well-known-symbol');
var IS_CLOUDFLARE_OR_GAS = require('../internals/environment-is-cloudflare-or-gas');
var V8_VERSION = require('../internals/environment-v8-version');

var SPECIES = wellKnownSymbol('species');

module.exports = function (METHOD_NAME) {
  // We can't use this feature detection in V8 since it causes
  // deoptimization and serious performance degradation
  // https://github.com/zloirock/core-js/issues/677
  return (V8_VERSION ? V8_VERSION >= 51 : IS_CLOUDFLARE_OR_GAS) || !fails(function () {
    var array = [1];
    var constructor = array.constructor = {};
    constructor[SPECIES] = function (length) {
      // Rhino 1.9.0+ passes 0 to the species constructor even when slice copies or splice deletes elements.
      // https://github.com/mozilla/rhino/blob/ae05f8160ee90d23e67e38fb5d4005771a2ace3f/rhino/src/main/java/org/mozilla/javascript/NativeArray.java#L1317-L1335
      // https://github.com/mozilla/rhino/blob/ae05f8160ee90d23e67e38fb5d4005771a2ace3f/rhino/src/main/java/org/mozilla/javascript/NativeArray.java#L1560
      // With no arguments, splice also discards the species result in Rhino 1.9.0 - 1.9.3.
      // https://github.com/mozilla/rhino/issues/2589
      return { foo: METHOD_NAME === 'slice' || METHOD_NAME === 'splice' ? length : 1 };
    };
    var result = array[METHOD_NAME](Boolean);
    // In Rhino 1.9.0 - 1.9.3, flat sets length on the species result, converts depth before reading length
    // and consults the constructors of nested arrays. Checking the first bug catches all affected versions.
    // https://github.com/mozilla/rhino/pull/2601
    return result.foo !== 1 || METHOD_NAME === 'flat' && 'length' in result;
  });
};
