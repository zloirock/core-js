'use strict';
var bind = require('../internals/function-bind-context');
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var anObject = require('../internals/an-object');
var aCallable = require('../internals/a-callable');
var aConstructor = require('../internals/a-constructor');
var aTypedArrayConstructor = require('../internals/a-typed-array-constructor');
var toObject = require('../internals/to-object');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var getIterator = require('../internals/get-iterator-internal');
var getIteratorMethod = require('../internals/get-iterator-method-internal');
var isArrayIteratorMethod = require('../internals/is-array-iterator-method');
var arrayFromConstructorAndList = require('../internals/array-from-constructor-and-list');
var isBigIntArray = require('../internals/is-big-int-array');
var toBigInt = require('../internals/to-big-int');

var $Array = Array;
var push = uncurryThis([].push);

module.exports = function from(source /* , mapfn, thisArg */) {
  var C = aConstructor(this);
  var argumentsLength = arguments.length;
  var mapfn = argumentsLength > 1 ? arguments[1] : undefined;
  var mapping = mapfn !== undefined;
  if (mapping) aCallable(mapfn);
  var O = toObject(source);
  // es.string.iterator dependency declared in es.typed-array.from since it's not required for constructors
  var iteratorMethod = getIteratorMethod(source);
  var i, length, result, thisIsBigIntArray, value, step, iterator, next;
  if (iteratorMethod !== undefined) {
    if (isArrayIteratorMethod(iteratorMethod)) {
      // the callback can change the source array
      if (mapping) O = arrayFromConstructorAndList($Array, O);
    } else {
      iterator = getIterator(source, iteratorMethod);
      next = iterator.next;
      O = [];
      while (!(step = anObject(call(next, iterator))).done) {
        push(O, step.value);
      }
    }
  }
  if (mapping && argumentsLength > 2) {
    mapfn = bind(mapfn, arguments[2]);
  }
  length = lengthOfArrayLike(O);
  result = new (aTypedArrayConstructor(C))(length);
  thisIsBigIntArray = isBigIntArray(result);
  for (i = 0; length > i; i++) {
    value = mapping ? mapfn(O[i], i) : O[i];
    // FF30- typed arrays doesn't properly convert objects to typed array values
    result[i] = thisIsBigIntArray ? toBigInt(value) : +value;
  }
  return result;
};
