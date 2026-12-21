'use strict';
var $ = require('../internals/export');
var from = require('../internals/array-from');
var checkCorrectnessOfIteration = require('../internals/check-correctness-of-iteration');
var ITERATOR_RESULT_WEBKIT_BUG = require('../internals/iterator-result-webkit-bug');
var DESCRIPTORS = require('../internals/descriptors');
var defineProperty = require('../internals/object-define-property').f;
var fails = require('../internals/fails');
var wellKnownSymbol = require('../internals/well-known-symbol');

var ITERATOR = wellKnownSymbol('iterator');
var STOP = {};

// V8 ~ Chrome < 66 and Firefox < 77 lose an error of the callback when the iterator `return` is not callable.
// V8 ~ Chrome < 84, Firefox < 77 and Safari < 14 also lose it when getting `return` throws.
// https://issues.chromium.org/issues/42200403
// https://bugs.webkit.org/show_bug.cgi?id=212378
// The probe also covers V8 calling `@@iterator` of a primitive with its wrapper object: a direct check of that needs
// a temporary method on a built-in prototype, which deoptimizes the prototype
var LOSES_CALLBACK_ERROR = fails(function () {
  var called;
  var iterator = {
    next: function () { return { done: !!called++ }; },
    'return': 1
  };
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  iterator[ITERATOR] = function () { return this; };
  for (var i = 0; i < (DESCRIPTORS ? 2 : 1); i++) {
    called = 0;
    if (i) defineProperty(iterator, 'return', { get: function () { throw iterator; } });
    try {
      // eslint-disable-next-line es/no-array-from -- required for testing
      Array.from(iterator, function () { throw STOP; });
      return true;
    } catch (error) {
      if (error !== STOP) return true;
    }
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
