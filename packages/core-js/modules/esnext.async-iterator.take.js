'use strict';
var $ = require('../internals/export');
var call = require('../internals/function-call');
var anObject = require('../internals/an-object');
var getIteratorDirect = require('../internals/get-iterator-direct');
var notANaN = require('../internals/not-a-nan');
var toPositiveInteger = require('../internals/to-positive-integer');
var createAsyncIteratorProxy = require('../internals/async-iterator-create-proxy');
var createIterResultObject = require('../internals/create-iter-result-object');
var closeAsyncIteration = require('../internals/async-iterator-close');

var AsyncIteratorProxy = createAsyncIteratorProxy(function (Promise) {
  var state = this;

  var createDone = function () {
    return createIterResultObject(undefined, true);
  };

  if (state.remaining) return new Promise(function (resolve, reject) {
    var settle = function (method, value) {
      method(value);
      state.active--;
      if (state.release && (state.done || !state.active)) {
        state.release();
        state.release = null;
      }
    };

    var doneAndReject = function (error) {
      state.done = true;
      settle(reject, error);
    };

    state.remaining--;
    state.active++;
    try {
      Promise.resolve(anObject(call(state.next, state.iterator))).then(function (step) {
        var result;
        try {
          if (anObject(step).done) {
            state.done = true;
            result = createDone();
          } else result = createIterResultObject(step.value, false);
        } catch (error2) { return doneAndReject(error2); }
        settle(resolve, result);
      }, doneAndReject);
    } catch (error) { doneAndReject(error); }
  });

  // another request is already waiting to close the source
  if (state.closing) return createDone();

  var close = function () {
    // the source could end or be closed in the meantime
    if (state.done) return createDone();
    state.done = true;
    return new Promise(function (resolve, reject) {
      closeAsyncIteration(state.iterator, resolve, createDone(), reject);
    });
  };

  if (!state.active) return close();

  // the source should be closed after the previous requests
  state.closing = true;
  return new Promise(function (resolve) {
    state.release = resolve;
  }).then(close);
});

// `AsyncIterator.prototype.take` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  take: function take(limit) {
    anObject(this);
    var remaining = toPositiveInteger(notANaN(+limit));
    return new AsyncIteratorProxy(getIteratorDirect(this), {
      remaining: remaining,
      // the number of requests in progress
      active: 0,
      closing: false,
      release: null
    });
  }
});
