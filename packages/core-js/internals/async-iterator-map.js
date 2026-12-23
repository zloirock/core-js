'use strict';
var call = require('../internals/function-call');
var aCallable = require('../internals/a-callable');
var anObject = require('../internals/an-object');
var getIteratorDirect = require('../internals/get-iterator-direct');
var createAsyncIteratorProxy = require('../internals/async-iterator-create-proxy');
var createIterResultObject = require('../internals/create-iter-result-object');
var closeAsyncIteration = require('../internals/async-iterator-close');
var awaitResult = require('../internals/async-iterator-await');

var AsyncIteratorProxy = createAsyncIteratorProxy(function (Promise) {
  var state = this;
  var mapper = state.mapper;
  var counter = state.counter++;

  return new Promise(function (resolve, reject) {
    var doneAndReject = function (error) {
      state.done = true;
      reject(error);
    };

    var ifAbruptCloseAsyncIterator = function (error) {
      if (state.done) return reject(error);
      state.done = true;
      closeAsyncIteration(state.iterator, reject, error, reject);
    };

    try {
      Promise.resolve(anObject(call(state.next, state.iterator))).then(function (step) {
        try {
          if (anObject(step).done) {
            state.done = true;
            resolve(createIterResultObject(undefined, true));
          } else {
            var value = step.value;
            try {
              awaitResult(Promise, mapper(value, counter), function (mapped) {
                resolve(createIterResultObject(mapped, false));
              }, ifAbruptCloseAsyncIterator);
            } catch (error2) { ifAbruptCloseAsyncIterator(error2); }
          }
        } catch (error) { doneAndReject(error); }
      }, doneAndReject);
    } catch (error) { doneAndReject(error); }
  });
});

// `AsyncIterator.prototype.map` method
// https://github.com/tc39/proposal-async-iterator-helpers
module.exports = function map(mapper) {
  anObject(this);
  aCallable(mapper);
  return new AsyncIteratorProxy(getIteratorDirect(this), {
    mapper: mapper
  });
};
