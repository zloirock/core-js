'use strict';
var $ = require('../internals/export');
var FREEZING = require('../internals/freezing');
var fails = require('../internals/fails');
var isObject = require('../internals/is-object');
var isExtensible = require('../internals/object-is-extensible');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var defineProperty = require('../internals/object-define-property').f;
var writableInternalKeys = require('../internals/v8-writable-internal-keys');
var onFreeze = require('../internals/internal-metadata').onFreeze;

// eslint-disable-next-line es/no-object-freeze -- safe
var $freeze = Object.freeze;
// eslint-disable-next-line es/no-object-seal -- safe
var $seal = Object.seal;
var FAILS_ON_PRIMITIVES = fails(function () { $freeze(1); });
// V8 6.1 - 15.3 freezes nothing in a sealed object whose only writable properties are internal;
// skip engines like Safari 5.1 where `freeze([])` leaves `length` writable
var INTERNAL_PROPERTIES_BUG = !fails(function () {
  return getOwnPropertyDescriptor($freeze([]), 'length').writable
    || !getOwnPropertyDescriptor($freeze($seal([])), 'length').writable;
});

// `Object.freeze` method
// https://tc39.es/ecma262/#sec-object.freeze
$({ target: 'Object', stat: true, forced: FAILS_ON_PRIMITIVES || INTERNAL_PROPERTIES_BUG, sham: !FREEZING }, {
  freeze: function freeze(it) {
    if (!$freeze || !isObject(it)) return it;
    var nonExtensible = INTERNAL_PROPERTIES_BUG && !isExtensible(it);
    $freeze(onFreeze(it));
    if (nonExtensible) {
      var keys = writableInternalKeys(it);
      for (var i = 0; i < keys.length; i++) defineProperty(it, keys[i], { writable: false });
    }
    return it;
  },
});
