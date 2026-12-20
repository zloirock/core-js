'use strict';
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var fails = require('../internals/fails');
var isObject = require('../internals/is-object');
var classof = require('../internals/classof-raw');
var ownKeys = require('../internals/own-keys');
var $WeakMap = require('../internals/weak-map-native').WeakMap;
var ARRAY_BUFFER_NON_EXTENSIBLE = require('../internals/array-buffer-non-extensible');

// eslint-disable-next-line es/no-object-isextensible -- safe
var $isExtensible = Object.isExtensible;
// eslint-disable-next-line es/no-object-issealed -- safe
var $isSealed = Object.isSealed;
var $preventExtensions = Object.preventExtensions;
var $getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
// eslint-disable-next-line es/no-object-getownpropertysymbols -- safe
var $getOwnPropertySymbols = Object.getOwnPropertySymbols;
var $Symbol = globalThis.Symbol;

// V8 < 4.7 and Rhino < 1.7.14 ignore own symbol properties
var SYMBOL_KEYS_BUG = !!$getOwnPropertySymbols && !fails(function () {
  var object = {};
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES5 syntax limitation
  object[$Symbol()] = 1;
  return !$isSealed($preventExtensions(object));
});
// IE11 and ChakraCore report a non-extensible WeakMap key as not sealed.
// This also affects objects with core-js metadata in a WeakMap.
var WEAK_MAP_KEY_BUG = fails(function () {
  var key = {};
  new $WeakMap().set(key, 1);
  return !$isSealed($preventExtensions(key));
});
var FORCED = ARRAY_BUFFER_NON_EXTENSIBLE || SYMBOL_KEYS_BUG || WEAK_MAP_KEY_BUG || fails(function () { $isSealed(1); });

// `Object.isSealed` method
// https://tc39.es/ecma262/#sec-object.issealed
$({ target: 'Object', stat: true, forced: FORCED }, {
  isSealed: function isSealed(it) {
    if (!isObject(it)) return true;
    if (ARRAY_BUFFER_NON_EXTENSIBLE && classof(it) === 'ArrayBuffer') return true;
    if (WEAK_MAP_KEY_BUG ? $isExtensible(it) : !$isSealed(it)) return false;
    var checkNative = false;
    if (WEAK_MAP_KEY_BUG || SYMBOL_KEYS_BUG) {
      var keys = WEAK_MAP_KEY_BUG ? ownKeys(it) : $getOwnPropertySymbols(it);
      for (var i = 0; i < keys.length; i++) {
        var descriptor = $getOwnPropertyDescriptor(it, keys[i]);
        if (!descriptor) continue;
        if (descriptor.configurable) {
          // ChakraCore can report a configurable length even on a sealed function.
          if (!WEAK_MAP_KEY_BUG || keys[i] !== 'length' || typeof it != 'function') return false;
          checkNative = true;
        }
      }
    }
    return !checkNative || $isSealed(it);
  },
});
