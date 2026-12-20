'use strict';
var globalThis = require('../internals/global-this');
var setPrototypeOf = require('../internals/object-set-prototype-of-simple');
var TypedArrayConstructors = require('../internals/typed-array-constructors');

var getPrototypeOf = Object.getPrototypeOf;
var TypedArray = getPrototypeOf(Int8Array);
var TypedArrayPrototype = getPrototypeOf(Int8Array.prototype);
var $TypeError = TypeError;
var NativeTypedArrayConstructors = {};

// old engines, like NodeJS 4 or Safari 9, have no `%TypedArray%`, the shared parent of typed arrays constructors and prototypes
// two flags since in NodeJS 6 after `core-js@2` only the constructors, replaced by its wrappers, do not have this parent
var INCORRECT_TYPED_ARRAY_CONSTRUCTOR = TypedArray === Function.prototype;
var INCORRECT_TYPED_ARRAY_PROTOTYPE = TypedArrayPrototype === Object.prototype;

if (INCORRECT_TYPED_ARRAY_CONSTRUCTOR) {
  // eslint-disable-next-line no-shadow -- safe
  TypedArray = function TypedArray() {
    throw new $TypeError('Incorrect invocation');
  };

  if (!INCORRECT_TYPED_ARRAY_PROTOTYPE) {
    TypedArray.prototype = TypedArrayPrototype;
    TypedArrayPrototype.constructor = TypedArray;
  }
}

if (INCORRECT_TYPED_ARRAY_PROTOTYPE) {
  TypedArrayPrototype = TypedArray.prototype;
}

Object.keys(TypedArrayConstructors).forEach(function (name) {
  var Constructor = globalThis[name];
  if (Constructor) {
    if (INCORRECT_TYPED_ARRAY_CONSTRUCTOR) {
      setPrototypeOf(Constructor, TypedArray);
    }
    if (INCORRECT_TYPED_ARRAY_PROTOTYPE) {
      setPrototypeOf(Constructor.prototype, TypedArrayPrototype);
    }
    NativeTypedArrayConstructors[name] = Constructor;
  }
});

module.exports = {
  TypedArray: TypedArray,
  TypedArrayPrototype: TypedArrayPrototype,
  NativeTypedArrayConstructors: NativeTypedArrayConstructors,
};
