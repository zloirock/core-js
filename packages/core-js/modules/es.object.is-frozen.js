'use strict';
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var fails = require('../internals/fails');
var isObject = require('../internals/is-object');
var classof = require('../internals/classof-raw');
var writableInternalKeys = require('../internals/v8-writable-internal-keys');
var ARRAY_BUFFER_NON_EXTENSIBLE = require('../internals/array-buffer-non-extensible');

// eslint-disable-next-line es/no-object-isfrozen -- safe
var $isFrozen = Object.isFrozen;
// eslint-disable-next-line es/no-object-freeze -- safe
var $freeze = Object.freeze;
// eslint-disable-next-line es/no-object-seal -- safe
var $seal = Object.seal;
// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var $getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
// eslint-disable-next-line es/no-object-getownpropertysymbols -- safe
var $getOwnPropertySymbols = Object.getOwnPropertySymbols;
var $Symbol = globalThis.Symbol;

// V8 6.1 - 15.3 reports a sealed array or function as frozen;
// skip engines like Safari 5.1 where `freeze([])` leaves `length` writable
var INTERNAL_PROPERTIES_BUG = !fails(function () {
  return $getOwnPropertyDescriptor($freeze([]), 'length').writable || !$isFrozen($seal([]));
});
// V8 < 4.7 and Rhino < 1.7.14 ignore own symbol properties
var SYMBOL_KEYS_BUG = !!$getOwnPropertySymbols && !!$getOwnPropertyDescriptor && !fails(function () {
  var object = {};
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  object[$Symbol()] = 1;
  return !$isFrozen($seal(object));
});
var FORCED = ARRAY_BUFFER_NON_EXTENSIBLE || INTERNAL_PROPERTIES_BUG || SYMBOL_KEYS_BUG || fails(function () { $isFrozen(1); });

// `Object.isFrozen` method
// https://tc39.es/ecma262/#sec-object.isfrozen
$({ target: 'Object', stat: true, forced: FORCED }, {
  isFrozen: function isFrozen(it) {
    if (!isObject(it)) return true;
    if (ARRAY_BUFFER_NON_EXTENSIBLE && classof(it) === 'ArrayBuffer') return true;
    if (!$isFrozen || !$isFrozen(it)) return false;
    if (INTERNAL_PROPERTIES_BUG && writableInternalKeys(it).length) return false;
    if (SYMBOL_KEYS_BUG) {
      var symbols = $getOwnPropertySymbols(it);
      for (var i = 0; i < symbols.length; i++) {
        var descriptor = $getOwnPropertyDescriptor(it, symbols[i]);
        if (descriptor && (descriptor.configurable || descriptor.writable)) return false;
      }
    }
    return true;
  },
});
