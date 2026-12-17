'use strict';
var fails = require('../internals/fails');
var IS_IE11 = require('../internals/environment-is-ie11');
var WeakMapNativeModule = require('../internals/weak-map-native');

var isFrozen = WeakMapNativeModule.isFrozen;
var set = WeakMapNativeModule.set;

// Chakra can unfreeze a key on insertion. Testing frozen keys can crash IE11.
// 0: unaffected, 1: check isFrozen, 2: only isSealed reveals the loss.
var mode = 1;
module.exports = !IS_IE11 && fails(function () {
  var map = new WeakMapNativeModule.WeakMap();
  var frozenArray = Object.freeze([]);
  set(map, frozenArray, 1);
  if (!isFrozen(frozenArray)) return true;
  // Another copy of core-js may have replaced one or both checks on arrays.
  if (!WeakMapNativeModule.isSealed(frozenArray)) {
    mode = 2;
    return true;
  }
  var fn = Object.freeze(function () { /* empty */ });
  if (!isFrozen(fn)) return false;
  set(map, fn, 1);
  return !isFrozen(fn);
}) ? mode : 0;
