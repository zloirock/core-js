'use strict';
var $ = require('../internals/export');
var fails = require('../internals/fails');
var isObject = require('../internals/is-object');
var classof = require('../internals/classof-raw');
var writableInternalKeys = require('../internals/v8-writable-internal-keys');
var ARRAY_BUFFER_NON_EXTENSIBLE = require('../internals/array-buffer-non-extensible');

// eslint-disable-next-line es/no-object-isfrozen -- safe
var $isFrozen = Object.isFrozen;
// eslint-disable-next-line es/no-object-seal -- safe
var $seal = Object.seal;

// V8 6.1 - 15.3 reports a sealed array or function as frozen
var INTERNAL_PROPERTIES_BUG = fails(function () { return $isFrozen($seal([])); });
var FORCED = ARRAY_BUFFER_NON_EXTENSIBLE || INTERNAL_PROPERTIES_BUG || fails(function () { $isFrozen(1); });

// `Object.isFrozen` method
// https://tc39.es/ecma262/#sec-object.isfrozen
$({ target: 'Object', stat: true, forced: FORCED }, {
  isFrozen: function isFrozen(it) {
    if (!isObject(it)) return true;
    if (ARRAY_BUFFER_NON_EXTENSIBLE && classof(it) === 'ArrayBuffer') return true;
    if (!$isFrozen || !$isFrozen(it)) return false;
    return !INTERNAL_PROPERTIES_BUG || !writableInternalKeys(it).length;
  }
});
