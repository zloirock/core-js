'use strict';
var DESCRIPTORS = require('../internals/descriptors');
var fails = require('../internals/fails');

// `Object.getOwnPropertyNames` in V8 < 4.9 (Chrome < 49, Node < 6) returns dictionary keys in hash table order.
module.exports = DESCRIPTORS && fails(function () {
  var object = { _: 0 };
  var keys = 'qwertyuiopasdfghjklz';
  var index = 0;
  while (index < keys.length) object[keys.charAt(index)] = index++;
  delete object._;
  // eslint-disable-next-line es/no-object-getownpropertynames -- required for testing
  return Object.getOwnPropertyNames(object).join('') !== keys;
});
