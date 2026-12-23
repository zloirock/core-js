import { checkIteratorStepErrorsAsync, checkNonThenableResults, checkThenableResults, createIterator, createReorderedAsyncIterator, observableReturn } from '../helpers/helpers.js';
import { STRICT, STRICT_THIS } from '../helpers/constants.js';

import Promise from 'core-js-pure/es/promise';
import AsyncIterator from 'core-js-pure/actual/async-iterator';
import Symbol from 'core-js-pure/es/symbol';

QUnit.test('AsyncIterator#filter', assert => {
  const { filter } = AsyncIterator.prototype;

  assert.isFunction(filter);
  assert.arity(filter, 1);
  assert.name(filter, 'filter');
  assert.nonEnumerable(AsyncIterator.prototype, 'filter');

  if (STRICT) {
    assert.throws(() => filter.call(undefined, () => { /* empty */ }), TypeError);
    assert.throws(() => filter.call(null, () => { /* empty */ }), TypeError);
  }

  assert.throws(() => filter.call(createIterator([1]), undefined), TypeError);
  assert.throws(() => filter.call(createIterator([1]), null), TypeError);
  assert.throws(() => filter.call(createIterator([1]), {}), TypeError);

  const counters = [];

  return filter.call(createIterator([1, 2, 3]), it => it % 2).toArray().then(it => {
    assert.arrayEqual(it, [1, 3], 'basic functionality');
    return filter.call(createIterator([1, 2, 3]), (value, counter) => {
      counters.push(counter);
      return value;
    }).toArray();
  }).then(() => {
    assert.arrayEqual(counters, [0, 1, 2], 'counter incremented');
    return filter.call(createIterator([1]), function (arg, counter) {
      assert.same(this, STRICT_THIS, 'this');
      assert.same(arguments.length, 2, 'arguments length');
      assert.same(arg, 1, 'argument');
      assert.same(counter, 0, 'counter');
    }).toArray();
  }).then(() => {
    return filter.call(createIterator([1]), () => { throw 42; }).toArray();
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error');
  });
});

QUnit.test('AsyncIterator#filter, closing the source', assert => {
  const { filter } = AsyncIterator.prototype;
  const error = new Error('predicate');

  function closes(callback, message) {
    const iterator = createIterator([1, 2], observableReturn);
    return filter.call(iterator, callback).toArray().then(() => {
      assert.avoid(message);
    }, error_ => {
      assert.same(error_, error, message);
      assert.same(iterator.returnCalls, 1, `${ message }: closed once`);
    });
  }

  return closes(() => { throw error; }, 'predicate exception').then(() => {
    return closes(() => Promise.reject(error), 'predicate rejection');
  });
});

QUnit.test('AsyncIterator#filter, errors of the source', assert => {
  const { filter } = AsyncIterator.prototype;
  return checkIteratorStepErrorsAsync(assert, iterable => filter.call(iterable[Symbol.iterator](), () => true).next());
});

QUnit.test('AsyncIterator#filter, thenable results of the callback', assert => {
  const { filter } = AsyncIterator.prototype;
  return checkThenableResults(assert, (iterator, callback) => filter.call(iterator, callback).next());
});

QUnit.test('AsyncIterator#filter, non-thenable results of the callback', assert => {
  const { filter } = AsyncIterator.prototype;
  return checkNonThenableResults(assert, (iterator, callback) => filter.call(iterator, callback).next());
});

QUnit.test('AsyncIterator#filter, overlapping next() calls', assert => {
  const { filter } = AsyncIterator.prototype;

  // values correspond to the order of requests, and there are no values after the end
  function check(elements, argument, expected, message) {
    const helper = filter.call(createIterator(elements), argument);
    const requests = [];
    const results = [];
    for (let i = 0; i < expected.length + 2; i++) {
      requests.push(helper.next());
      results.push(i < expected.length ? { value: expected[i], done: false } : { value: undefined, done: true });
    }
    return Promise.all(requests).then(it => assert.deepEqual(it, results, message));
  }

  return Promise.all([
    check([1, 2, 3, 4], it => it % 2, [1, 3], 'predicate'),
    check([1, 2, 3, 4], it => Promise.resolve(it % 2 === 0), [2, 4], 'async predicate'),
  ]);
});

QUnit.test('AsyncIterator#filter, overlapping next() calls, reads settle out of order', assert => {
  const { filter } = AsyncIterator.prototype;
  const counters = {};
  const helper = filter.call(createReorderedAsyncIterator([1, 2, 3, 4], 0, 3), (it, counter) => {
    counters[it] = counter;
    return it !== 2;
  });
  const requests = [helper.next(), helper.next(), helper.next(), helper.next()];
  return Promise.all(requests).then(results => {
    assert.deepEqual(results, [
      { value: 1, done: false },
      { value: 3, done: false },
      { value: 4, done: false },
      { value: undefined, done: true },
    ], 'order of values');
    assert.deepEqual(counters, { 1: 0, 2: 1, 3: 2, 4: 3 }, 'counters correspond to the order of elements');
  });
});

QUnit.test('AsyncIterator#filter, overlapping next() calls, an error', assert => {
  const { filter } = AsyncIterator.prototype;
  const error = new Error('predicate');
  const iterator = createIterator([1, 2, 3], observableReturn);
  const helper = filter.call(iterator, it => {
    if (it === 1) throw error;
    return it === 3;
  });
  const requests = [helper.next(), helper.next(), helper.next()];
  return requests[0].then(() => {
    assert.avoid();
  }, error_ => {
    assert.same(error_, error, 'the request of this value is rejected');
    return Promise.all([requests[1], requests[2], helper.next()]);
  }).then(results => {
    assert.deepEqual(results, [
      { value: 3, done: false },
      { value: undefined, done: true },
      { value: undefined, done: true },
    ], 'values that were already requested are not lost');
    assert.same(iterator.returnCalls, 1, 'closed once');
  });
});

QUnit.test('AsyncIterator#filter, return() during a pending next() call', assert => {
  const { filter } = AsyncIterator.prototype;

  function check(selected, expected) {
    const message = `selected: ${ selected }`;
    const done = { value: undefined, done: true };
    let reads = 0;
    let closed = 0;
    const helper = filter.call({
      next() {
        // Keep the regression bounded if the closed source is read.
        return ++reads < 5 ? { value: reads, done: false } : { value: undefined, done: true };
      },
      return() {
        closed++;
        return { done: true };
      },
    }, it => Promise.resolve(it === selected));
    const requests = [helper.next(), helper.next(), helper.return(), helper.next()];
    const before = reads;
    assert.same(closed, 1, `${ message }: does not wait for pending requests`);
    return Promise.all(requests).then(results => {
      assert.deepEqual(results, [expected, done, done, done], `${ message }: results`);
      assert.same(reads, before, `${ message }: the closed source is not read`);
      assert.same(closed, 1, `${ message }: closed once`);
    });
  }

  return Promise.all([
    check(null, { value: undefined, done: true }),
    // a value that was already requested is not lost
    check(2, { value: 2, done: false }),
  ]);
});

QUnit.test('AsyncIterator#filter, the source is closed only once', assert => {
  const { filter } = AsyncIterator.prototype;
  const error = new Error('callback');

  function check(returnInCallback, message) {
    let closed = 0;
    const helper = filter.call(createIterator([1, 2], {
      return() {
        if (closed++ === 0 && !returnInCallback) helper.return();
        return { done: true };
      },
    }), () => {
      if (returnInCallback) helper.return();
      throw error;
    });
    return helper.next().then(() => {
      assert.avoid(message);
    }, error_ => {
      assert.same(error_, error, message);
      assert.same(closed, 1, `${ message }: closed once`);
      return helper.next();
    }).then(result => {
      assert.deepEqual(result, { value: undefined, done: true }, `${ message }: done after the error`);
    });
  }

  return check(true, 'an error after return()').then(() => check(false, 'return() during the closing'));
});

QUnit.test('AsyncIterator#filter, return() during the closing after an error', assert => {
  const { filter } = AsyncIterator.prototype;
  const error = new Error('callback');
  const closing = Promise.withResolvers();
  let waited = false;
  let requests;

  // Keep the regression bounded if these calls wait for the closing.
  const timer = setTimeout(() => {
    waited = true;
    closing.resolve({ done: true });
  }, 1e3);

  const helper = filter.call(createIterator([1, 2], {
    return() {
      requests = Promise.all([helper.return(), helper.next()]).then(results => {
        clearTimeout(timer);
        closing.resolve({ done: true });
        return results;
      });
      return closing.promise;
    },
  }), () => { throw error; });

  return helper.next().then(() => {
    assert.avoid();
  }, error_ => {
    assert.same(error_, error, 'callback error');
    return requests;
  }).then(results => {
    assert.deepEqual(results, [{ value: undefined, done: true }, { value: undefined, done: true }], 'results');
    assert.false(waited, 'other calls do not wait for the closing');
  });
});
