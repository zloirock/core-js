'use strict';
var $ = require('../internals/export');
var bind = require('../internals/function-bind-context');
var call = require('../internals/function-call');
var anObject = require('../internals/an-object');
var toObject = require('../internals/to-object');
var callWithSafeIterationClosing = require('../internals/call-with-safe-iteration-closing');
var isArrayIteratorMethod = require('../internals/is-array-iterator-method');
var isConstructor = require('../internals/is-constructor');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var createProperty = require('../internals/create-property');
var setArrayLength = require('../internals/array-set-length');
var getIterator = require('../internals/get-iterator-internal');
var getIteratorMethod = require('../internals/get-iterator-method-internal');
var iteratorClose = require('../internals/iterator-close');
var doesNotExceedSafeInteger = require('../internals/does-not-exceed-safe-integer');
var checkCorrectnessOfIteration = require('../internals/check-correctness-of-iteration');
var ITERATOR_RESULT_WEBKIT_BUG = require('../internals/iterator-result-webkit-bug');
var fails = require('../internals/fails');
var wellKnownSymbol = require('../internals/well-known-symbol');

var $Array = Array;
var ITERATOR = wellKnownSymbol('iterator');
var STOP = {};

// V8 ~ Chrome < 66 and Firefox < 77 lose an error of the callback when the iterator `return` is not callable.
// It also covers V8 calling `@@iterator` of a primitive with its wrapper object: a direct check of that needs
// a temporary method on a built-in prototype, which deoptimizes the prototype
var LOSES_CALLBACK_ERROR = fails(function () {
  var iterable = {};
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  iterable[ITERATOR] = function () {
    return { next: function () { return { done: false, value: 1 }; }, return: 1 };
  };
  try {
    // eslint-disable-next-line es/no-array-from -- required for testing
    Array.from(iterable, function () { throw STOP; });
  } catch (error) {
    if (error !== STOP) throw error;
  }
});

var INCORRECT_ITERATION = ITERATOR_RESULT_WEBKIT_BUG || LOSES_CALLBACK_ERROR || !checkCorrectnessOfIteration(function (iterable) {
  // eslint-disable-next-line es/no-array-from -- required for testing
  Array.from(iterable);
});

// `Array.from` method
// https://tc39.es/ecma262/#sec-array.from
$({ target: 'Array', stat: true, forced: INCORRECT_ITERATION }, {
  from: function from(arrayLike /* , mapfn = undefined, thisArg = undefined */) {
    var IS_CONSTRUCTOR = isConstructor(this);
    var argumentsLength = arguments.length;
    var mapfn = argumentsLength > 1 ? arguments[1] : undefined;
    var mapping = mapfn !== undefined;
    if (mapping) mapfn = bind(mapfn, argumentsLength > 2 ? arguments[2] : undefined);
    var O = toObject(arrayLike);
    // dependency: es.string.iterator
    var iteratorMethod = getIteratorMethod(arrayLike);
    var index = 0;
    var length, result, step, iterator, next, value;
    // if the target is not iterable or it's an array with the default iterator - use a simple case
    if (iteratorMethod !== undefined && !(this === $Array && isArrayIteratorMethod(iteratorMethod))) {
      result = IS_CONSTRUCTOR ? new this() : [];
      iterator = getIterator(arrayLike, iteratorMethod);
      next = iterator.next;
      for (;!(step = anObject(call(next, iterator))).done; index++) {
        try {
          doesNotExceedSafeInteger(index);
        } catch (error) {
          iteratorClose(iterator, 'throw', error);
        }
        value = mapping ? callWithSafeIterationClosing(iterator, mapfn, [step.value, index], true) : step.value;
        try {
          createProperty(result, index, value);
        } catch (error) {
          iteratorClose(iterator, 'throw', error);
        }
      }
    } else {
      length = lengthOfArrayLike(O);
      result = IS_CONSTRUCTOR ? new this(length) : $Array(length);
      for (;length > index; index++) {
        value = mapping ? mapfn(O[index], index) : O[index];
        createProperty(result, index, value);
        // array iterators check the length on each step
        if (iteratorMethod !== undefined) length = lengthOfArrayLike(O);
      }
    }
    setArrayLength(result, index);
    return result;
  },
});
