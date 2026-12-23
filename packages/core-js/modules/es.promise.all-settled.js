'use strict';
var $ = require('../internals/export');
var call = require('../internals/function-call');
var aCallable = require('../internals/a-callable');
var newPromiseCapabilityModule = require('../internals/new-promise-capability');
var perform = require('../internals/perform');
var iterate = require('../internals/iterate');
var PROMISE_STATICS_INCORRECT_ITERATION = require('../internals/promise-statics-incorrect-iteration');

// Rhino adds a leading space to the status of rejected promises
// https://github.com/mozilla/rhino/issues/2624
// an error means that the method is missing or does not support custom constructors, that's not this bug
var INCORRECT_STATUS = !PROMISE_STATICS_INCORRECT_ITERATION && perform(function () {
  var result;
  var FakePromise = function (exec) {
    exec(function (value) { result = value; }, function () { /* empty */ });
  };
  FakePromise.resolve = function (it) { return it; };
  // eslint-disable-next-line es/no-promise, es/no-promise-all-settled, unicorn/no-thenable -- required for testing
  call(Promise.allSettled, FakePromise, [{ then: function (resolve, reject) { reject(); } }]);
  return result[0].status === 'rejected';
}).value === false;

// `Promise.allSettled` method
// https://tc39.es/ecma262/#sec-promise.allsettled
$({ target: 'Promise', stat: true, forced: PROMISE_STATICS_INCORRECT_ITERATION || INCORRECT_STATUS }, {
  allSettled: function allSettled(iterable) {
    var C = this;
    var capability = newPromiseCapabilityModule.f(C);
    var resolve = capability.resolve;
    var reject = capability.reject;
    var result = perform(function () {
      var promiseResolve = aCallable(C.resolve);
      var values = [];
      var counter = 0;
      var remaining = 1;
      iterate(iterable, function (promise) {
        var index = counter++;
        var alreadyCalled = false;
        remaining++;
        call(promiseResolve, C, promise).then(function (value) {
          if (alreadyCalled) return;
          alreadyCalled = true;
          values[index] = { status: 'fulfilled', value: value };
          --remaining || resolve(values);
        }, function (error) {
          if (alreadyCalled) return;
          alreadyCalled = true;
          values[index] = { status: 'rejected', reason: error };
          --remaining || resolve(values);
        });
      });
      --remaining || resolve(values);
    });
    if (result.error) reject(result.value);
    return capability.promise;
  }
});
