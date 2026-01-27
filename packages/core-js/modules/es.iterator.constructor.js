// @types: proposals/iterator-helpers
// @types: proposals/iterator-sequencing
// @types: proposals/explicit-resource-management
'use strict';
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var anInstance = require('../internals/an-instance');
var anObject = require('../internals/an-object');
var isCallable = require('../internals/is-callable');
var defineBuiltInAccessor = require('../internals/define-built-in-accessor');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var createProperty = require('../internals/create-property');
var fails = require('../internals/fails');
var hasOwn = require('../internals/has-own-property');
var wellKnownSymbol = require('../internals/well-known-symbol');
var IteratorPrototype = require('../internals/iterator-prototype');
var IS_PURE = require('../internals/is-pure');

var CONSTRUCTOR = 'constructor';
var ITERATOR = 'Iterator';
var TO_STRING_TAG = wellKnownSymbol('toStringTag');

var $TypeError = TypeError;
var NativeIterator = globalThis[ITERATOR];
var getPrototypeOf = Object.getPrototypeOf;

// FF56- have non-standard global helper `Iterator`
var FORCED = IS_PURE
  || !isCallable(NativeIterator)
  || NativeIterator.prototype !== IteratorPrototype
  // FF44- non-standard `Iterator` passes previous tests
  || !fails(function () { NativeIterator({}); });

var IteratorConstructor = function Iterator() {
  anInstance(this, IteratorPrototype);
  if (getPrototypeOf(this) === IteratorPrototype) throw new $TypeError('Abstract class Iterator not directly constructable');
};

var defineIteratorPrototypeAccessor = function (key, value) {
  defineBuiltInAccessor(IteratorPrototype, key, {
    configurable: true,
    get: function () {
      return value;
    },
    set: function (replacement) {
      anObject(this);
      if (this === IteratorPrototype) throw new $TypeError("You can't redefine this property");
      if (hasOwn(this, key)) this[key] = replacement;
      else createProperty(this, key, replacement);
    },
  });
};

// the first V8 iterator helpers (Chrome 117-118) have data properties instead of the accessors
var HAS_ACCESSORS = (getOwnPropertyDescriptor(IteratorPrototype, TO_STRING_TAG) || {}).get;

if (!HAS_ACCESSORS) {
  // @dependency: es.object.to-string
  defineIteratorPrototypeAccessor(TO_STRING_TAG, ITERATOR);
}

if (FORCED || !HAS_ACCESSORS || !hasOwn(IteratorPrototype, CONSTRUCTOR) || IteratorPrototype[CONSTRUCTOR] === Object) {
  defineIteratorPrototypeAccessor(CONSTRUCTOR, FORCED ? IteratorConstructor : NativeIterator);
}

IteratorConstructor.prototype = IteratorPrototype;

// `Iterator` constructor
// https://tc39.es/ecma262/#sec-iterator
$({ global: true, constructor: true, forced: FORCED }, {
  Iterator: IteratorConstructor,
});
