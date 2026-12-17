'use strict';
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var fails = require('../internals/fails');
var isObject = require('../internals/is-object');
var classof = require('../internals/classof-raw');
var ownKeys = require('../internals/own-keys');
var $WeakMap = require('../internals/weak-map-native').WeakMap;
var writableInternalKeys = require('../internals/v8-writable-internal-keys');
var ARRAY_BUFFER_NON_EXTENSIBLE = require('../internals/array-buffer-non-extensible');

// eslint-disable-next-line es/no-object-isextensible -- safe
var $isExtensible = Object.isExtensible;
// eslint-disable-next-line es/no-object-isfrozen -- safe
var $isFrozen = Object.isFrozen;
var $preventExtensions = Object.preventExtensions;
var $seal = Object.seal;
var $getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
// eslint-disable-next-line es/no-object-getownpropertysymbols -- safe
var $getOwnPropertySymbols = Object.getOwnPropertySymbols;
var $Symbol = globalThis.Symbol;

// V8 6.1 - 15.3 reports a sealed array or function as frozen
var INTERNAL_PROPERTIES_BUG = $isFrozen($seal([]));
// V8 < 4.7 and Rhino < 1.7.14 ignore own symbol properties
var SYMBOL_KEYS_BUG = !!$getOwnPropertySymbols && !fails(function () {
  var object = {};
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES5 syntax limitation
  object[$Symbol()] = 1;
  return !$isFrozen($seal(object));
});
// IE11 and ChakraCore report a non-extensible WeakMap key as not frozen.
// This also affects objects with core-js metadata in a WeakMap.
var WEAK_MAP_KEY_BUG = fails(function () {
  var key = {};
  new $WeakMap().set(key, 1);
  return !$isFrozen($preventExtensions(key));
});
var FORCED = ARRAY_BUFFER_NON_EXTENSIBLE || INTERNAL_PROPERTIES_BUG || SYMBOL_KEYS_BUG || WEAK_MAP_KEY_BUG
  || fails(function () { $isFrozen(1); });

// `Object.isFrozen` method
// https://tc39.es/ecma262/#sec-object.isfrozen
$({ target: 'Object', stat: true, forced: FORCED }, {
  isFrozen: function isFrozen(it) {
    if (!isObject(it)) return true;
    if (ARRAY_BUFFER_NON_EXTENSIBLE && classof(it) === 'ArrayBuffer') return true;
    if (WEAK_MAP_KEY_BUG ? $isExtensible(it) : !$isFrozen(it)) return false;
    if (INTERNAL_PROPERTIES_BUG && writableInternalKeys(it).length) return false;
    var checkNative = false;
    if (WEAK_MAP_KEY_BUG || SYMBOL_KEYS_BUG) {
      var keys = WEAK_MAP_KEY_BUG ? ownKeys(it) : $getOwnPropertySymbols(it);
      for (var i = 0; i < keys.length; i++) {
        var descriptor = $getOwnPropertyDescriptor(it, keys[i]);
        if (!descriptor) continue;
        if (descriptor.writable) return false;
        if (descriptor.configurable) {
          // ChakraCore can report a configurable length even on a frozen function.
          if (!WEAK_MAP_KEY_BUG || keys[i] !== 'length' || typeof it != 'function') return false;
          checkNative = true;
        }
      }
    }
    return !checkNative || $isFrozen(it);
  },
});
