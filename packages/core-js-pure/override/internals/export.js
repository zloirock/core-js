'use strict';
var globalThis = require('../internals/global-this');
var apply = require('../internals/function-apply');
var uncurryThis = require('../internals/function-uncurry-this-clause');
var isCallable = require('../internals/is-callable');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var isForced = require('../internals/is-forced');
var path = require('../internals/path');
var bind = require('../internals/function-bind-context');
var createNonEnumerableProperty = require('../internals/create-non-enumerable-property');
var defineBuiltIn = require('../internals/define-built-in');
var copyConstructorProperties = require('../internals/copy-constructor-properties');
var hasOwn = require('../internals/has-own-property');
var inheritIfRequired = require('../internals/inherit-if-required');
// add debugging info
require('../internals/shared-store');

var wrapConstructor = function (NativeConstructor, arity, namespace) {
  var Wrapper = function (a, b, c) {
    var instance;
    if (this instanceof Wrapper) {
      switch (arguments.length) {
        case 0: instance = new NativeConstructor(); break;
        case 1: instance = new NativeConstructor(a); break;
        case 2: instance = new NativeConstructor(a, b); break;
        default: instance = new NativeConstructor(a, b, c);
      } return inheritIfRequired(instance, this, Wrapper);
    } return apply(NativeConstructor, this, arguments);
  };
  Wrapper.prototype = NativeConstructor.prototype;
  // Function length is not configurable in some old engines.
  // Rhino 1.7.15+ reports it as configurable but silently ignores the new value.
  // https://github.com/mozilla/rhino/issues/2702
  try {
    defineBuiltIn(Wrapper, 'length', arity === undefined ? NativeConstructor.length : arity, { nonWritable: true });
  } catch (error) { /* empty */ }
  // previously exported methods take precedence over native properties
  if (namespace) copyConstructorProperties(Wrapper, namespace);
  copyConstructorProperties(Wrapper, NativeConstructor);
  return Wrapper;
};

/*
  options.target          - name of the target object
  options.global          - target is the global object
  options.stat            - export as static methods of target
  options.proto           - export as prototype methods of target
  options.real            - real prototype method for the `pure` version
  options.forced          - export even if the native feature is available
  options.bind            - bind methods to the target, required for the `pure` version
  options.wrap            - wrap constructors to preventing global pollution, required for the `pure` version
  options.constructor     - the export is a constructor with a non-writable .prototype
  options.unsafe          - use the simple assignment of property instead of defineProperty
  options.sham            - add a flag to not completely full polyfills
  options.enumerable      - export as enumerable property
  options.nonConfigurable - export as non-configurable property
  options.nonWritable     - export as non-writable property
  options.dontCallGetSet  - prevent calling a getter on target
  options.name            - the .name of the function if it does not match the key
  options.arity           - the .length of the function if it does not match its parameters
*/
module.exports = function (options, source) {
  var TARGET = options.target;
  var GLOBAL = options.global;
  var STATIC = options.stat;
  var PROTO = options.proto;

  var nativeSource = GLOBAL ? globalThis : STATIC ? globalThis[TARGET] : globalThis[TARGET] && globalThis[TARGET].prototype;

  var target = GLOBAL ? path : path[TARGET] || createNonEnumerableProperty(path, TARGET, {})[TARGET];
  var targetPrototype = target.prototype;

  var FORCED, USE_NATIVE, VIRTUAL_PROTOTYPE;
  var key, sourceProperty, targetProperty, nativeProperty, resultProperty, descriptor, enumerableKey;

  for (key in source) {
    FORCED = isForced(GLOBAL ? key : TARGET + (STATIC ? '.' : '#') + key, options.forced);
    // contains in native
    USE_NATIVE = !FORCED && nativeSource && hasOwn(nativeSource, key);

    targetProperty = target[key];

    // forced constructor exports can still reuse a native
    if (nativeSource && (USE_NATIVE || options.constructor === true)) if (options.dontCallGetSet) {
      descriptor = getOwnPropertyDescriptor(nativeSource, key);
      nativeProperty = descriptor && descriptor.value;
    } else nativeProperty = nativeSource[key];

    // export native or implementation
    if (!nativeProperty) USE_NATIVE = false;
    sourceProperty = USE_NATIVE ? nativeProperty : source[key];

    if (!FORCED && !PROTO && typeof targetProperty == typeof sourceProperty) continue;

    // bind methods to global for calling from export context
    if (options.bind && USE_NATIVE) resultProperty = bind(sourceProperty, globalThis);
    // wrap global constructors for prevent changes in this version
    else if (options.wrap && USE_NATIVE) resultProperty = wrapConstructor(sourceProperty, options.arity, targetProperty);
    // make static versions for prototype methods
    else if (PROTO && isCallable(sourceProperty)) resultProperty = uncurryThis(sourceProperty);
    // default case
    else resultProperty = sourceProperty;

    if (options.constructor === true && isCallable(resultProperty) && resultProperty !== nativeProperty) {
      defineBuiltIn(resultProperty, 'prototype', resultProperty.prototype, { nonWritable: true, nonConfigurable: true });
      // Changing `.prototype` to non-writable switches the constructor to V8 dictionary mode;
      // enumerating an object inheriting from it restores fast properties.
      for (enumerableKey in { __proto__: resultProperty }) if (enumerableKey) break;
    }

    // add a flag to not completely full polyfills without modifying natives used as is
    if ((!USE_NATIVE || resultProperty !== nativeProperty)
      && (options.sham || (sourceProperty && sourceProperty.sham) || (targetProperty && targetProperty.sham))) {
      createNonEnumerableProperty(resultProperty, 'sham', true);
    }

    defineBuiltIn(target, key, resultProperty, options);

    if (PROTO) {
      VIRTUAL_PROTOTYPE = TARGET + 'Prototype';
      if (!hasOwn(path, VIRTUAL_PROTOTYPE)) {
        createNonEnumerableProperty(path, VIRTUAL_PROTOTYPE, {});
      }
      // export virtual prototype methods
      createNonEnumerableProperty(path[VIRTUAL_PROTOTYPE], key, sourceProperty);
      // export real prototype methods
      if (options.real && targetPrototype && (FORCED || !targetPrototype[key])) {
        createNonEnumerableProperty(targetPrototype, key, sourceProperty);
      }
    }
  }
};
