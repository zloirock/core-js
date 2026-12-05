'use strict';
var FREEZING = require('../internals/freezing');
var globalThis = require('../internals/global-this');
var uncurryThis = require('../internals/function-uncurry-this');
var defineBuiltIns = require('../internals/define-built-ins');
var InternalMetadataModule = require('../internals/internal-metadata');
var collection = require('../internals/collection');
var collectionWeak = require('../internals/collection-weak');
var isObject = require('../internals/is-object');
var InternalStateModule = require('../internals/internal-state');
var fails = require('../internals/fails');
var NATIVE_WEAK_MAP = require('../internals/weak-map-basic-detection');

var $Object = Object;
// eslint-disable-next-line es/no-object-isextensible -- safe
var isExtensible = $Object.isExtensible;
// eslint-disable-next-line es/no-object-isfrozen -- safe
var isFrozen = $Object.isFrozen;
// eslint-disable-next-line es/no-object-issealed -- safe
var isSealed = $Object.isSealed;
// eslint-disable-next-line es/no-object-freeze -- safe
var freeze = $Object.freeze;
// eslint-disable-next-line es/no-object-seal -- safe
var seal = $Object.seal;

var IS_IE11 = !globalThis.ActiveXObject && 'ActiveXObject' in globalThis;
var InternalWeakMap;

var wrapper = function (init) {
  return function WeakMap() {
    return init(this, arguments.length ? arguments[0] : undefined);
  };
};

// `WeakMap` constructor
// https://tc39.es/ecma262/#sec-weakmap-constructor
var $WeakMap = collection('WeakMap', wrapper, collectionWeak);
var WeakMapPrototype = $WeakMap.prototype;
var nativeSet = uncurryThis(WeakMapPrototype.set);

// Chakra Edge bug: adding frozen arrays to WeakMap unfreeze them
var hasMSEdgeFreezingBug = function () {
  return FREEZING && fails(function () {
    var frozenArray = freeze([]);
    nativeSet(new $WeakMap(), frozenArray, 1);
    return !isFrozen(frozenArray);
  });
};

// IE11 WeakMap frozen keys fix
// We can't use feature detection because it crash some old IE builds
// https://github.com/zloirock/core-js/issues/485
if (NATIVE_WEAK_MAP) if (IS_IE11) {
  InternalWeakMap = collectionWeak.getConstructor(wrapper, 'WeakMap', true);
  InternalMetadataModule.enable();
  var nativeDelete = uncurryThis(WeakMapPrototype['delete']);
  var nativeHas = uncurryThis(WeakMapPrototype.has);
  var nativeGet = uncurryThis(WeakMapPrototype.get);
  var hasInternalState = InternalStateModule.has;
  var enforceInternalState = InternalStateModule.enforce;
  // IE11 also loses the internal state of a non-extensible instance,
  // so such an instance without the state keeps the store in itself under an extensible key
  var FROZEN_KEYS = {};
  var getFrozenStore = function (that, create) {
    var state, store;
    if (hasInternalState(that) || isExtensible(that)) {
      state = enforceInternalState(that);
      if (!state.frozen && create) state.frozen = new InternalWeakMap();
      return state.frozen;
    }
    store = nativeGet(that, FROZEN_KEYS);
    if (!store && create) nativeSet(that, FROZEN_KEYS, store = new InternalWeakMap());
    return store;
  };
  defineBuiltIns(WeakMapPrototype, {
    'delete': function (key) {
      var store;
      if (isObject(key) && !isExtensible(key)) {
        return nativeDelete(this, key) || !!(store = getFrozenStore(this)) && store['delete'](key);
      } return nativeDelete(this, key);
    },
    has: function has(key) {
      var store;
      if (isObject(key) && !isExtensible(key)) {
        return nativeHas(this, key) || !!(store = getFrozenStore(this)) && store.has(key);
      } return nativeHas(this, key);
    },
    get: function get(key) {
      var store;
      if (isObject(key) && !isExtensible(key)) {
        if (nativeHas(this, key)) return nativeGet(this, key);
        store = getFrozenStore(this);
        return store ? store.get(key) : undefined;
      } return nativeGet(this, key);
    },
    set: function set(key, value) {
      if (isObject(key) && !isExtensible(key)) {
        nativeHas(this, key) ? nativeSet(this, key, value) : getFrozenStore(this, true).set(key, value);
      } else nativeSet(this, key, value);
      return this;
    }
  });
// Chakra Edge frozen keys fix
} else if (hasMSEdgeFreezingBug()) {
  defineBuiltIns(WeakMapPrototype, {
    set: function set(key, value) {
      var check, restore;
      // not only arrays: functions, `arguments`, wrappers, errors and objects with indices or deleted keys
      if (isObject(key) && !isExtensible(key)) {
        if (isFrozen(key)) {
          check = isFrozen;
          restore = freeze;
        } else if (isSealed(key)) {
          check = isSealed;
          restore = seal;
        }
      }
      nativeSet(this, key, value);
      // only if the native `set` has reset it: a proxy key can refuse it
      if (restore && !check(key)) restore(key);
      return this;
    }
  });
}
