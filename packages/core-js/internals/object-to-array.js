'use strict';
var V8_NAMES_ORDER_BUG = require('../internals/v8-names-order-bug');
var uncurryThis = require('../internals/function-uncurry-this');
var getOwnPropertyNamesModule = require('../internals/object-get-own-property-names');
var toObject = require('../internals/to-object');

var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
var objectKeys = Object.keys;
var push = uncurryThis([].push);

// `Object.{ entries, values }` methods implementation
var createMethod = function (TO_ENTRIES) {
  return function (it) {
    var O = toObject(it);
    // the slot is read on a call: the symbol polyfill, loaded at any moment, replaces it to hide its keys
    var keys = V8_NAMES_ORDER_BUG ? objectKeys(O) : getOwnPropertyNamesModule.f(O);
    var length = keys.length;
    var i = 0;
    var result = [];
    var key, descriptor;
    while (length > i) {
      key = keys[i++];
      descriptor = getOwnPropertyDescriptor(O, key);
      if (descriptor && descriptor.enumerable) {
        push(result, TO_ENTRIES ? [key, O[key]] : O[key]);
      }
    }
    return result;
  };
};

module.exports = {
  // `Object.entries` method
  // https://tc39.es/ecma262/#sec-object.entries
  entries: createMethod(true),
  // `Object.values` method
  // https://tc39.es/ecma262/#sec-object.values
  values: createMethod(false),
};
