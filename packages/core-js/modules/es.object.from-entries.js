// @types: proposals/object-from-entries
'use strict';
var $ = require('../internals/export');
var iterate = require('../internals/iterate');
var createProperty = require('../internals/create-property');
var checkCorrectnessOfIteration = require('../internals/check-correctness-of-iteration');

// V8 and Rhino incorrectly close the iterator on errors from IteratorStepValue.
// https://issues.chromium.org/issues/585348296
// https://github.com/mozilla/rhino/issues/2627
var INCORRECT_ITERATION = !checkCorrectnessOfIteration(function (iterable) {
  // eslint-disable-next-line es/no-object-fromentries -- required for testing
  Object.fromEntries(iterable);
}, true);

// `Object.fromEntries` method
// https://tc39.es/ecma262/#sec-object.fromentries
$({ target: 'Object', stat: true, forced: INCORRECT_ITERATION }, {
  fromEntries: function fromEntries(iterable) {
    var obj = {};
    // @dependency: es.array.iterator
    iterate(iterable, function (k, v) {
      createProperty(obj, k, v);
    }, { AS_ENTRIES: true });
    return obj;
  },
});
