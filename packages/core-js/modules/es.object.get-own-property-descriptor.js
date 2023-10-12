'use strict';
var $ = require('../internals/export');
var fails = require('../internals/fails');
var toIndexedObject = require('../internals/to-indexed-object');
var toPropertyKey = require('../internals/to-property-key');
var getOwnPropertyDescriptorModule = require('../internals/object-get-own-property-descriptor');

var FORCED = fails(function () {
  getOwnPropertyDescriptorModule.f(1);
  // Rhino 1.7.13-1.9.3 misses dense array indices when the key needs conversion.
  // https://github.com/mozilla/rhino/issues/2600
  return !getOwnPropertyDescriptorModule.f([1], [0]);
});

// `Object.getOwnPropertyDescriptor` method
// https://tc39.es/ecma262/#sec-object.getownpropertydescriptor
$({ target: 'Object', stat: true, forced: FORCED }, {
  getOwnPropertyDescriptor: function getOwnPropertyDescriptor(it, key) {
    return getOwnPropertyDescriptorModule.f(toIndexedObject(it), toPropertyKey(key));
  },
});
