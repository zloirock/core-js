'use strict';
var $ = require('../internals/export');
var call = require('../internals/function-call');
var anObject = require('../internals/an-object');
var getIteratorDirect = require('../internals/get-iterator-direct');
var notANaN = require('../internals/not-a-nan');
var toPositiveInteger = require('../internals/to-positive-integer');
var createAsyncIteratorProxy = require('../internals/async-iterator-create-proxy');
var createIterResultObject = require('../internals/create-iter-result-object');

var AsyncIteratorProxy = createAsyncIteratorProxy(function (Promise) {
  var state = this;

  var read = function () {
    return state.done ? createIterResultObject(undefined, true) : new Promise(function (resolve, reject) {
      var finish = function (method, value) {
        state.done = true;
        if (state.release) state.release();
        method(value);
      };

      var doneAndReject = function (error) {
        finish(reject, error);
      };

      var loop = function () {
        try {
          Promise.resolve(anObject(call(state.next, state.iterator))).then(function (step) {
            try {
              // the helper can be closed while it's skipping
              if (anObject(step).done || (state.remaining && state.done)) {
                finish(resolve, createIterResultObject(undefined, true));
              } else if (state.remaining) {
                if (!--state.remaining) {
                  state.release();
                  state.release = null;
                  if (!state.waiting) state.skipping = null;
                }
                loop();
              } else resolve(createIterResultObject(step.value, false));
            } catch (error2) { doneAndReject(error2); }
          }, doneAndReject);
        } catch (error) { doneAndReject(error); }
      };

      loop();
    });
  };

  // the first request skips items, the others wait for it and keep their order
  if (state.skipping) {
    state.waiting++;
    return state.skipping.then(function () {
      if (!--state.waiting) state.skipping = null;
      return read();
    });
  }

  if (state.remaining) state.skipping = new Promise(function (resolve) {
    state.release = resolve;
  });

  return read();
});

// `AsyncIterator.prototype.drop` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  drop: function drop(limit) {
    anObject(this);
    var remaining = toPositiveInteger(notANaN(+limit));
    return new AsyncIteratorProxy(getIteratorDirect(this), {
      remaining: remaining,
      skipping: null,
      // the number of requests that wait for the end of skipping
      waiting: 0,
      release: null
    });
  }
});
