'use strict';
var defineProperty = require('../internals/object-define-property').f;
var wellKnownSymbol = require('../internals/well-known-symbol');

var ITERATOR = wellKnownSymbol('iterator');
var SAFE_CLOSING = false;

try {
  var called = 0;
  var iteratorWithReturn = {
    next: function () {
      return { done: !!called++ };
    },
    'return': function () {
      SAFE_CLOSING = true;
    }
  };
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  iteratorWithReturn[ITERATOR] = function () {
    return this;
  };
  // eslint-disable-next-line es/no-array-from, no-throw-literal -- required for testing
  Array.from(iteratorWithReturn, function () { throw 2; });
} catch (error) { /* empty */ }

module.exports = function (exec, SKIP_CLOSING) {
  try {
    if (!SKIP_CLOSING && !SAFE_CLOSING) return false;
  } catch (error) { return false; } // workaround of old WebKit + `eval` bug
  var ITERATION_SUPPORT = false;
  var STEP_ERRORS_CLOSING = false;
  var object = {};
  try {
    object[ITERATOR] = function () {
      return {
        next: function () {
          return { done: ITERATION_SUPPORT = true };
        }
      };
    };
    exec(object);
  } catch (error) { /* empty */ }
  // V8 ~ Chrome 51-53 and Rhino, and for some consumers modern V8 and Hermes,
  // incorrectly close the iterator on errors from IteratorStepValue
  // https://github.com/mozilla/rhino/issues/2627
  if (ITERATION_SUPPORT) try {
    object[ITERATOR] = function () {
      return {
        next: function () {
          // eslint-disable-next-line no-throw-literal -- required for testing
          return defineProperty({}, 'value', { get: function () { throw 1; } });
        },
        'return': function () {
          STEP_ERRORS_CLOSING = true;
        }
      };
    };
    exec(object);
  } catch (error) { /* empty */ }
  return ITERATION_SUPPORT && !STEP_ERRORS_CLOSING;
};
