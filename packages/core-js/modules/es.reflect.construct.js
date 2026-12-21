'use strict';
var $ = require('../internals/export');
var getBuiltIn = require('../internals/get-built-in');
var apply = require('../internals/function-apply');
var bind = require('../internals/function-bind');
var arrayFromConstructorAndList = require('../internals/array-from-constructor-and-list');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var aConstructor = require('../internals/a-constructor');
var anObject = require('../internals/an-object');
var isObject = require('../internals/is-object');
var create = require('../internals/object-create');
var fails = require('../internals/fails');

var nativeConstruct = getBuiltIn('Reflect', 'construct');
var $Array = Array;
var ObjectPrototype = Object.prototype;
var push = [].push;

// `Reflect.construct` method
// https://tc39.es/ecma262/#sec-reflect.construct
// MS Edge supports only 2 arguments and argumentsList argument is optional
// FF Nightly sets third argument as `new.target`, but does not create `this` from it
// Firefox < 45 ignores `newTarget` for built-in constructors
// https://bugzilla.mozilla.org/show_bug.cgi?id=1055472
// `Boolean` is checked only where `Object` fails, like in Rhino 1.9, where `Object` ignores `newTarget`:
// in V8, the check on a constructor of a primitive wrapper switches its prototype to the slow dictionary mode
var NEW_TARGET_BUG = fails(function () {
  var F = function () { /* empty */ };
  return !(nativeConstruct(function () { /* empty */ }, [], F) instanceof F)
    || !(nativeConstruct(Object, [], F) instanceof F || nativeConstruct(Boolean, [], F) instanceof F);
});

// Rhino treats a missing, `undefined` or `null` argument list as empty.
// https://github.com/mozilla/rhino/issues/2704
var ARGS_BUG = !fails(function () {
  nativeConstruct(function () { /* empty */ });
});

var FORCED = NEW_TARGET_BUG || ARGS_BUG;

$({ target: 'Reflect', stat: true, forced: FORCED, sham: FORCED }, {
  construct: function construct(Target, args /* , newTarget */) {
    aConstructor(Target);
    var newTarget = arguments.length < 3 ? Target : aConstructor(arguments[2]);
    anObject(args);
    if (ARGS_BUG && !NEW_TARGET_BUG) return nativeConstruct(Target, args, newTarget);
    var length = lengthOfArrayLike(args);
    if (Target === newTarget) {
      // w/o altered newTarget, optimization for small number of arguments
      // V8 3.19.13 can skip a constructor after repeated calls to Array at the same `new` site
      // https://github.com/v8/v8/commit/5b2c1a50d9d04167c8c83855365e86720ee4f3b6
      if (Target === $Array) switch (length) {
        case 0: return [];
        case 1: return $Array(args[0]);
      } else switch (length) {
        case 0: return new Target();
        case 1: return new Target(args[0]);
        case 2: return new Target(args[0], args[1]);
        case 3: return new Target(args[0], args[1], args[2]);
        case 4: return new Target(args[0], args[1], args[2], args[3]);
      }
      // w/o altered newTarget, lot of arguments case
      args = arrayFromConstructorAndList($Array, args, length);
      var $args = [null];
      apply(push, $args, args);
      return new (apply(bind, Target, $args))();
    }
    // with altered newTarget, not support built-in constructors
    args = arrayFromConstructorAndList($Array, args, length);
    var proto = newTarget.prototype;
    var instance = create(isObject(proto) ? proto : ObjectPrototype);
    var result = apply(Target, instance, args);
    return isObject(result) ? result : instance;
  }
});
