'use strict';
var globalThis = require('../internals/global-this');
var fails = require('../internals/fails');
var hasOwn = require('../internals/has-own-property');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;

var $TypeError = TypeError;
var Uint8Array = globalThis.Uint8Array;

// Safari <= 5.1 fails to delete a missing array index: `false` or a TypeError in strict mode
var MISSING_INDEX_BUG = fails(function () { return !delete [][0]; });
// V8 < 4.5 and PhantomJS report a successful deletion of a typed array element, but keep it
var KEPT_INDEX_BUG = !!Uint8Array && !fails(function () {
  var typedArray = new Uint8Array(1);
  return !delete typedArray[0] || !getOwnPropertyDescriptor(typedArray, 0);
});

var deleteProperty = function (O, P) {
  return MISSING_INDEX_BUG && !hasOwn(O, P) || delete O[P] && !(KEPT_INDEX_BUG && getOwnPropertyDescriptor(O, P));
};

module.exports = function (O, P) {
  if (!deleteProperty(O, P)) throw new $TypeError('Cannot delete property');
};

module.exports.deleteProperty = deleteProperty;
