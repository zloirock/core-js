'use strict';
var $ = require('../internals/export');
var from = require('../internals/array-from');
var checkCorrectnessOfIteration = require('../internals/check-correctness-of-iteration');
var ITERATOR_RESULT_WEBKIT_BUG = require('../internals/iterator-result-webkit-bug');
var fails = require('../internals/fails');
var wellKnownSymbol = require('../internals/well-known-symbol');

var ITERATOR = wellKnownSymbol('iterator');
var STOP = {};

// V8 ~ Chrome < 66 and Firefox < 77 lose an error of the callback when the iterator `return` is not callable.
// It also covers V8 calling `@@iterator` of a primitive with its wrapper object: a direct check of that needs
// a temporary method on a built-in prototype, which deoptimizes the prototype
var LOSES_CALLBACK_ERROR = fails(function () {
  var iterable = {};
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  iterable[ITERATOR] = function () {
    return { next: function () { return { done: false, value: 1 }; }, 'return': 1 };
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
  from: from
});
