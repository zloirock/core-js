'use strict';
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var fails = require('../internals/fails');
var isObject = require('../internals/is-object');
var classof = require('../internals/classof-raw');
var ARRAY_BUFFER_NON_EXTENSIBLE = require('../internals/array-buffer-non-extensible');

// eslint-disable-next-line es/no-object-issealed -- safe
var $isSealed = Object.isSealed;
// eslint-disable-next-line es/no-object-preventextensions -- safe
var $preventExtensions = Object.preventExtensions;
// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var $getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
// eslint-disable-next-line es/no-object-getownpropertysymbols -- safe
var $getOwnPropertySymbols = Object.getOwnPropertySymbols;
var $Symbol = globalThis.Symbol;

// V8 < 4.7 and Rhino < 1.7.14 ignore own symbol properties
var SYMBOL_KEYS_BUG = !!$getOwnPropertySymbols && !!$getOwnPropertyDescriptor && !fails(function () {
  var object = {};
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  object[$Symbol()] = 1;
  return !$isSealed($preventExtensions(object));
});
var FORCED = ARRAY_BUFFER_NON_EXTENSIBLE || SYMBOL_KEYS_BUG || fails(function () { $isSealed(1); });

// `Object.isSealed` method
// https://tc39.es/ecma262/#sec-object.issealed
$({ target: 'Object', stat: true, forced: FORCED }, {
  isSealed: function isSealed(it) {
    if (!isObject(it)) return true;
    if (ARRAY_BUFFER_NON_EXTENSIBLE && classof(it) === 'ArrayBuffer') return true;
    if (!$isSealed || !$isSealed(it)) return false;
    if (SYMBOL_KEYS_BUG) {
      var symbols = $getOwnPropertySymbols(it);
      for (var i = 0; i < symbols.length; i++) {
        var descriptor = $getOwnPropertyDescriptor(it, symbols[i]);
        if (descriptor && descriptor.configurable) return false;
      }
    }
    return true;
  },
});
