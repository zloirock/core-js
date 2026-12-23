'use strict';
var $ = require('../internals/export');
var call = require('../internals/function-call');
var aCallable = require('../internals/a-callable');
var anObject = require('../internals/an-object');
var getIteratorDirect = require('../internals/get-iterator-direct');
var createAsyncIteratorProxy = require('../internals/async-iterator-create-proxy');
var createIterResultObject = require('../internals/create-iter-result-object');
var getAsyncIteratorFlattenable = require('../internals/get-async-iterator-flattenable');
var closeAsyncIteration = require('../internals/async-iterator-close');
var awaitResult = require('../internals/async-iterator-await');
var Results = require('../internals/async-iterator-results');

var AsyncIteratorProxy = createAsyncIteratorProxy(function (Promise) {
  var state = this;
  var results = state.results;

  // requests that wait for the next inner iterator
  var dropRequested = function (rest) {
    var count = state.requested - rest;
    state.requested = rest;
    results.finish(count);
  };

  var readSource = function () {
    // the first of waiting requests gets the error
    var onError = function (error) {
      state.done = true;
      if (!state.requested) return;
      dropRequested(1);
      state.requested = 0;
      results.settle(results.slot(), 'reject', error);
    };

    var ifAbruptCloseAsyncIterator = function (error) {
      if (state.done) return onError(error);
      state.done = true;
      dropRequested(1);
      closeAsyncIteration(state.iterator, onError, error, onError);
    };

    var onMapped = function (mapped) {
      var inner;
      try {
        inner = getAsyncIteratorFlattenable(mapped);
      } catch (error4) { return ifAbruptCloseAsyncIterator(error4); }
      // closed while the mapper was working
      if (state.done) return closeAsyncIteration(inner.iterator, dropRequested, 0, onError);
      state.inner = inner;
      var requested = state.requested;
      state.requested = 0;
      readInner(inner, requested);
    };

    try {
      Promise.resolve(anObject(call(state.next, state.iterator))).then(function (step) {
        var value, mapped;
        try {
          if (anObject(step).done) state.done = true;
          else if (!state.done) value = step.value;
        } catch (error2) { return onError(error2); }
        if (state.done) return dropRequested(0);
        var mapper = state.mapper;
        try {
          mapped = mapper(value, state.counter++);
        } catch (error3) { return ifAbruptCloseAsyncIterator(error3); }
        awaitResult(Promise, mapped, onMapped, ifAbruptCloseAsyncIterator);
      }, onError);
    } catch (error) { onError(error); }
  };

  var readInner = function (inner, count) {
    while (count--) {
      if (state.done) results.finish(1);
      else readInnerItem(inner);
    }
  };

  var readInnerItem = function (inner) {
    // the counter identifies the inner iterator, pending reads should not keep it
    var group = state.counter;
    var slot = results.slot(group);

    var onError = function (error) {
      if (slot.dropped) return;
      var iterator = state.iterator;

      var reject = function () {
        results.settle(slot, 'reject', error);
      };

      var closeSource = function () {
        closeAsyncIteration(iterator, reject, error, reject);
        iterator = null;
      };

      if (state.done) return reject();
      state.done = true;
      results.confirm(slot);
      dropRequested(0);
      // an error of an earlier inner iterator
      if (state.inner && state.counter !== group) closeAsyncIteration(state.inner.iterator, closeSource, error, closeSource);
      else closeSource();
    };

    try {
      Promise.resolve(anObject(call(inner.next, inner.iterator))).then(function (step) {
        if (slot.dropped) return;
        var value, done;
        try {
          done = !!anObject(step).done;
          if (!done) value = step.value;
        } catch (error2) { return onError(error2); }
        if (!done || slot.request) return results.settle(slot, 'resolve', createIterResultObject(value, done));
        var count = results.drop(slot, group);
        if (state.done) results.finish(count);
        else if (state.inner && state.counter === group) {
          state.inner = null;
          state.requested = count;
          readSource();
        } else if (state.inner) readInner(state.inner, count);
        else state.requested += count;
      }, onError);
    } catch (error) { onError(error); }
  };

  return new Promise(function (resolve, reject) {
    results.request(resolve, reject);
    if (state.inner) readInnerItem(state.inner);
    else if (!state.requested++) readSource();
  });
});

// `AsyncIterator.prototype.flatMap` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  flatMap: function flatMap(mapper) {
    anObject(this);
    aCallable(mapper);
    return new AsyncIteratorProxy(getIteratorDirect(this), {
      mapper: mapper,
      inner: null,
      requested: 0,
      results: new Results(),
      // the first of waiting requests can get an error of the source
      release: function () {
        if (this.requested > 1) {
          this.results.finish(this.requested - 1);
          this.requested = 1;
        }
      }
    });
  }
});
