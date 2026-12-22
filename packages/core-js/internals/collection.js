'use strict';
/* eslint-disable no-self-compare -- NaN check */
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var uncurryThis = require('../internals/function-uncurry-this');
var isForced = require('../internals/is-forced');
var defineBuiltIn = require('../internals/define-built-in');
var InternalMetadataModule = require('../internals/internal-metadata');
var iterate = require('../internals/iterate');
var anInstance = require('../internals/an-instance');
var isCallable = require('../internals/is-callable');
var isNullOrUndefined = require('../internals/is-null-or-undefined');
var isObject = require('../internals/is-object');
var fails = require('../internals/fails');
var checkCorrectnessOfIteration = require('../internals/check-correctness-of-iteration');
var setToStringTag = require('../internals/set-to-string-tag');
var inheritIfRequired = require('../internals/inherit-if-required');

// one positive NaN for all NaN keys, created at runtime: SWC turns `NaN` into `0 / 0`, which is a negative NaN on x86
// eslint-disable-next-line math/no-static-nan-calculations -- canonical NaN
var NAN = parseFloat('x');

module.exports = function (CONSTRUCTOR_NAME, wrapper, common) {
  var IS_MAP = CONSTRUCTOR_NAME.indexOf('Map') !== -1;
  var IS_WEAK = CONSTRUCTOR_NAME.indexOf('Weak') !== -1;
  var ADDER = IS_MAP ? 'set' : 'add';
  var NativeConstructor = globalThis[CONSTRUCTOR_NAME];
  var NativePrototype = NativeConstructor && NativeConstructor.prototype;
  var Constructor = NativeConstructor;
  var exported = {};
  var BUGGY_NAN = false;

  // weak collections get a new object instead of a primitive key: the native method checks the receiver and finds nothing
  var fixMethod = function (KEY) {
    var uncurriedNativeMethod = uncurryThis(NativePrototype[KEY]);
    defineBuiltIn(NativePrototype, KEY, KEY === 'add' ? function add(value) {
      uncurriedNativeMethod(this, value === 0 ? 0 : BUGGY_NAN && value !== value ? NAN : value);
      return this;
    } : KEY === 'delete' ? function (key) {
      return uncurriedNativeMethod(this, IS_WEAK && !isObject(key) ? {} : key === 0 ? 0 : BUGGY_NAN && key !== key ? NAN : key);
    } : KEY === 'get' ? function get(key) {
      return uncurriedNativeMethod(this, IS_WEAK && !isObject(key) ? {} : key === 0 ? 0 : BUGGY_NAN && key !== key ? NAN : key);
    } : KEY === 'has' ? function has(key) {
      return uncurriedNativeMethod(this, IS_WEAK && !isObject(key) ? {} : key === 0 ? 0 : BUGGY_NAN && key !== key ? NAN : key);
    } : function set(key, value) {
      uncurriedNativeMethod(this, key === 0 ? 0 : BUGGY_NAN && key !== key ? NAN : key, value);
      return this;
    });
  };

  var REPLACE = !isCallable(NativeConstructor) || isForced(
    CONSTRUCTOR_NAME,
    !(IS_WEAK || NativePrototype.forEach && !fails(function () {
      new NativeConstructor().entries().next();
    }))
  );

  if (REPLACE) {
    // create collection constructor
    Constructor = common.getConstructor(wrapper, CONSTRUCTOR_NAME, IS_MAP, ADDER);
    InternalMetadataModule.enable();
  } else if (isForced(CONSTRUCTOR_NAME, true)) {
    var instance = new Constructor();
    // early implementations not supports chaining
    var HASNT_CHAINING = instance[ADDER](IS_WEAK ? {} : -0, 1) !== instance;
    // V8 ~ Chromium 42- weak collections and Firefox 37- `WeakMap` throw on primitives, but should return false
    var THROWS_ON_PRIMITIVES = fails(function () { instance.has(1); });
    // most early implementations doesn't supports iterables, most modern - not close it correctly
    // eslint-disable-next-line no-new -- required for testing
    var ACCEPT_ITERABLES = checkCorrectnessOfIteration(function (iterable) { new NativeConstructor(iterable); });
    // for early implementations -0 and +0 not the same
    var BUGGY_ZERO = !IS_WEAK && fails(function () {
      // V8 ~ Chromium 42- fails only with 5+ elements
      var $instance = new NativeConstructor();
      var index = 5;
      while (index--) $instance[ADDER](index, index);
      return !$instance.has(-0);
    });
    // Hermes < 0.13 compares NaN bits, https://github.com/meta/hermes/pull/1329
    // Safari < 13 and React Native < 0.79 hash them, and NaN from arithmetic has the sign bit on x86
    // https://bugs.webkit.org/show_bug.cgi?id=197362
    // https://github.com/facebook/hermes/commit/c908a05d2823b757c53a6f758683e0756a9883c5
    BUGGY_NAN = !IS_WEAK && fails(function () {
      var $instance = new NativeConstructor();
      // a zero created at runtime: minifiers fold `0 / 0`
      var zero = $instance.size;
      $instance[ADDER](NAN, 1);
      return !$instance.has(-NAN) || !$instance.has(zero / zero);
    });
    // Hermes keeps -0 from an array passed to the `Set` constructor while `Set.prototype.add` is native
    // https://github.com/meta/hermes/issues/2429
    var BUGGY_ZERO_FROM_ARRAY = CONSTRUCTOR_NAME === 'Set' && ACCEPT_ITERABLES && !fails(function () {
      return 1 / new NativeConstructor([-0]).entries().next().value[0] !== -Infinity;
    });

    if (!ACCEPT_ITERABLES) {
      Constructor = wrapper(function (dummy, iterable) {
        anInstance(dummy, NativePrototype);
        var that = inheritIfRequired(new NativeConstructor(), dummy, Constructor);
        if (!isNullOrUndefined(iterable)) iterate(iterable, that[ADDER], { that: that, AS_ENTRIES: IS_MAP });
        return that;
      });
      Constructor.prototype = NativePrototype;
      NativePrototype.constructor = Constructor;
    }

    if (THROWS_ON_PRIMITIVES || BUGGY_ZERO || BUGGY_NAN) {
      fixMethod('delete');
      fixMethod('has');
      IS_MAP && fixMethod('get');
    }

    if (BUGGY_ZERO || BUGGY_ZERO_FROM_ARRAY || BUGGY_NAN || HASNT_CHAINING) fixMethod(ADDER);

    // weak collections should not contains .clear method
    if (IS_WEAK && NativePrototype.clear) delete NativePrototype.clear;
  }

  exported[CONSTRUCTOR_NAME] = Constructor;
  $({ global: true, constructor: true, forced: Constructor !== NativeConstructor }, exported);

  setToStringTag(Constructor, CONSTRUCTOR_NAME);

  if (!IS_WEAK) common.setStrong(Constructor, CONSTRUCTOR_NAME, IS_MAP);

  return Constructor;
};
