'use strict';
var globalThis = require('../internals/global-this');
var apply = require('../internals/function-apply');
var uncurryThis = require('../internals/function-uncurry-this-clause');
var isCallable = require('../internals/is-callable');
var path = require('../internals/path');
var createNonEnumerableProperty = require('../internals/create-non-enumerable-property');
var defineBuiltIn = require('../internals/define-built-in');
var inheritIfRequired = require('../internals/inherit-if-required');
var hasOwn = require('../internals/has-own-property');
// add debugging info
require('../internals/shared-store');

var create = Object.create;

var wrapConstructor = function (NativeConstructor, arity) {
  var NativePrototype = NativeConstructor.prototype;
  var Wrapper = function (a, b, c) {
    var instance;
    if (this instanceof Wrapper) {
      switch (arguments.length) {
        case 0: instance = new NativeConstructor(); break;
        case 1: instance = new NativeConstructor(a); break;
        case 2: instance = new NativeConstructor(a, b); break;
        default: instance = new NativeConstructor(a, b, c);
      } return inheritIfRequired(instance, this, NativePrototype);
    } return apply(NativeConstructor, this, arguments);
  };
  Wrapper.prototype = NativePrototype;
  // function length is not configurable in some old engines
  try {
    defineBuiltIn(Wrapper, 'length', arity === undefined ? NativeConstructor.length : arity, { nonWritable: true });
  } catch (error) { /* empty */ }
  return Wrapper;
};

// copy own properties (by reference, non-enumerable) with a guard against poisoned getters.
// serves both the namespace-copy export (a fresh object exposing the native's properties
// without exposing the native) and the previous-container merge on re-export
var copyOwnProperties = function (from, to) {
  var names = Object.getOwnPropertyNames(from);
  for (var i = 0; i < names.length; i++) {
    try {
      createNonEnumerableProperty(to, names[i], from[names[i]]);
    } catch (error) { /* empty */ }
  }
  return to;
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
  options.namespace       - the exported value is a namespace object
  options.name            - the .name of the function if it does not match the key
  options.arity           - the .length of the function if it does not match its parameters
*/
module.exports = function (options, source) {
  var TARGET = options.target;
  var GLOBAL = options.global;
  var STATIC = options.stat;
  var PROTO = options.proto;
  var FORCED = options.forced;

  var nativeSource = GLOBAL ? globalThis : STATIC ? globalThis[TARGET] : globalThis[TARGET] && globalThis[TARGET].prototype;

  var target = GLOBAL ? path : path[TARGET] || (path[TARGET] = create(null));
  var targetPrototype = target.prototype;

  Object.keys(source).forEach(function (key) {
    // contains in native
    var USE_NATIVE = !FORCED && nativeSource && hasOwn(nativeSource, key);
    var nativeProperty, descriptor;

    // Forced constructor exports can still reuse a native.
    if (nativeSource && (USE_NATIVE || options.constructor === true)) if (options.dontCallGetSet) {
      descriptor = Object.getOwnPropertyDescriptor(nativeSource, key);
      nativeProperty = descriptor && descriptor.value;
    } else nativeProperty = nativeSource[key];

    // An own property with an undefined value still needs the implementation.
    USE_NATIVE = USE_NATIVE && nativeProperty !== undefined;

    // export native or implementation
    if (!nativeProperty) USE_NATIVE = false;
    var baseResultProperty = USE_NATIVE ? nativeProperty : source[key];

    if (!FORCED && !PROTO && !options.namespace && typeof target[key] == typeof baseResultProperty) return;

    // make static versions of prototype methods
    var resultProperty = PROTO && isCallable(baseResultProperty) ? uncurryThis(baseResultProperty)
      // bind methods to global for calling from export context
      : options.bind && USE_NATIVE ? baseResultProperty.bind(globalThis)
      // wrap global constructors for prevent changes in this version
      : options.wrap && USE_NATIVE ? wrapConstructor(baseResultProperty, options.arity)
      // expose a copy of a native namespace object (see `options.namespace` above) - the
      // module-passed `source[key]` object IS the namespace container it exports
      : options.namespace && USE_NATIVE ? copyOwnProperties(baseResultProperty, source[key])
      // default case
      : baseResultProperty;

    if (options.constructor === true && isCallable(resultProperty) && resultProperty !== nativeProperty) {
      defineBuiltIn(resultProperty, 'prototype', resultProperty.prototype, { nonWritable: true, nonConfigurable: true });
    }

    // add a flag to not completely full polyfills without modifying natives used as is
    if ((!USE_NATIVE || resultProperty !== nativeProperty)
      && (options.sham || (baseResultProperty && baseResultProperty.sham))) {
      createNonEnumerableProperty(resultProperty, 'sham', true);
    }

    var previous = GLOBAL && target[key];

    defineBuiltIn(target, key, resultProperty, options);

    if (previous && typeof previous == 'object') copyOwnProperties(previous, resultProperty);

    if (PROTO) {
      var VIRTUAL_PROTOTYPE = TARGET + 'Prototype';
      if (!hasOwn(path, VIRTUAL_PROTOTYPE)) {
        createNonEnumerableProperty(path, VIRTUAL_PROTOTYPE, create(null));
      }
      // export virtual prototype methods
      createNonEnumerableProperty(path[VIRTUAL_PROTOTYPE], key, baseResultProperty);
      // export real prototype methods
      if (options.real && targetPrototype && (FORCED || !targetPrototype[key])) {
        createNonEnumerableProperty(targetPrototype, key, baseResultProperty);
      }
    }
  });
};
