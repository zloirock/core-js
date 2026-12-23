'use strict';
var $ = require('../internals/export');
var call = require('../internals/function-call');
var aCallable = require('../internals/a-callable');
var anObject = require('../internals/an-object');
var getIteratorDirect = require('../internals/get-iterator-direct');
var createAsyncIteratorProxy = require('../internals/async-iterator-create-proxy');
var createIterResultObject = require('../internals/create-iter-result-object');
var closeAsyncIteration = require('../internals/async-iterator-close');
var awaitResult = require('../internals/async-iterator-await');
var Results = require('../internals/async-iterator-results');

var AsyncIteratorProxy = createAsyncIteratorProxy(function (Promise) {
  var state = this;
  var predicate = state.predicate;
  var results = state.results;

  var read = function () {
    var counter = state.counter++;
    var slot = results.slot();
    var value;

    var onError = function (error) {
      state.done = true;
      results.settle(slot, 'reject', error);
    };

    var ifAbruptCloseAsyncIterator = function (error) {
      if (state.done) return onError(error);
      state.done = true;
      results.confirm(slot);
      // closing of the source can be long
      predicate = value = null;
      closeAsyncIteration(state.iterator, onError, error, onError);
    };

    var onSelected = function (selected) {
      if (slot.dropped) return;
      if (selected) results.settle(slot, 'resolve', createIterResultObject(value, false));
      else {
        results.drop(slot, slot);
        if (state.done) results.finish(1);
        else read();
      }
    };

    try {
      Promise.resolve(anObject(call(state.next, state.iterator))).then(function (step) {
        // the source ended before this value
        if (slot.dropped) return;
        var result;
        try {
          if (anObject(step).done) {
            state.done = true;
            return results.finish(results.drop(slot));
          }
          value = step.value;
        } catch (error2) { return onError(error2); }
        try {
          result = predicate(value, counter);
        } catch (error3) { return ifAbruptCloseAsyncIterator(error3); }
        awaitResult(Promise, result, onSelected, ifAbruptCloseAsyncIterator);
      }, onError);
    } catch (error) { onError(error); }
  };

  return new Promise(function (resolve, reject) {
    results.request(resolve, reject);
    read();
  });
});

// `AsyncIterator.prototype.filter` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  filter: function filter(predicate) {
    anObject(this);
    aCallable(predicate);
    return new AsyncIteratorProxy(getIteratorDirect(this), {
      predicate: predicate,
      results: new Results()
    });
  }
});
