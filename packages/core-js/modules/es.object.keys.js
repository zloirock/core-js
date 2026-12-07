'use strict';
var $ = require('../internals/export');
var DESCRIPTORS = require('../internals/descriptors');
var toObject = require('../internals/to-object');
var nativeKeys = require('../internals/object-keys');
var fails = require('../internals/fails');

var FAILS_ON_PRIMITIVES = fails(function () { nativeKeys(1); });

// `Object.keys` method
// https://tc39.es/ecma262/#sec-object.keys
// Without descriptors, force our wrapper so a pre-existing `Object.keys` does not expose this copy's enumerable hidden keys.
$({ target: 'Object', stat: true, forced: !DESCRIPTORS || FAILS_ON_PRIMITIVES }, {
  keys: function keys(it) {
    return nativeKeys(toObject(it));
  }
});
