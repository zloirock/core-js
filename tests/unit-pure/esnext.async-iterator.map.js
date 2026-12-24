import { checkNonThenableResults, checkThenableResults, createIterator, createReorderedAsyncIterator, observableReturn } from '../helpers/helpers.js';
import { HAS_FALSY_CALLABLE, STRICT, STRICT_THIS } from '../helpers/constants.js';

import Promise from 'core-js-pure/es/promise';
import AsyncIterator from 'core-js-pure/actual/async-iterator';

QUnit.test('AsyncIterator#map', assert => {
  const { map } = AsyncIterator.prototype;

  assert.isFunction(map);
  assert.arity(map, 1);
  assert.name(map, 'map');
  assert.nonEnumerable(AsyncIterator.prototype, 'map');

  if (STRICT) {
    assert.throws(() => map.call(undefined, () => { /* empty */ }), TypeError);
    assert.throws(() => map.call(null, () => { /* empty */ }), TypeError);
  }

  assert.throws(() => map.call(createIterator([1]), undefined), TypeError);
  assert.throws(() => map.call(createIterator([1]), null), TypeError);
  assert.throws(() => map.call(createIterator([1]), {}), TypeError);

  const counters = [];

  return map.call(createIterator([1, 2, 3]), it => it ** 2).toArray().then(it => {
    assert.arrayEqual(it, [1, 4, 9], 'basic functionality');
    return map.call(createIterator([1, 2, 3]), (value, counter) => {
      counters.push(counter);
      return value;
    }).toArray();
  }).then(() => {
    assert.arrayEqual(counters, [0, 1, 2], 'counter incremented');
    return map.call(createIterator([1]), function (arg, counter) {
      assert.same(this, STRICT_THIS, 'this');
      assert.same(arguments.length, 2, 'arguments length');
      assert.same(arg, 1, 'argument');
      assert.same(counter, 0, 'counter');
    }).toArray();
  }).then(() => {
    return map.call(createIterator([1]), () => { throw 42; }).toArray();
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error');
  }).then(() => {
    let calls = 0;
    const iterator = createIterator([1, 2, 3], {
      next() { calls++; throw 43; },
    });
    const mapped = map.call(iterator, it => it);
    return mapped.next().then(() => {
      assert.avoid();
    }, error => {
      assert.same(error, 43, 'rejection on next() sync error');
      assert.same(calls, 1, 'next() called once');
      return mapped.next();
    }).then(result => {
      assert.true(result.done, 'done after next() sync error');
      assert.same(calls, 1, 'next() not called again after sync error');
    });
  });
});

QUnit.test('AsyncIterator#map, closing the source', assert => {
  const { map } = AsyncIterator.prototype;
  const error = new Error('mapper');

  function closes(callback, message) {
    const iterator = createIterator([1, 2], observableReturn);
    return map.call(iterator, callback).toArray().then(() => {
      assert.avoid(message);
    }, error_ => {
      assert.same(error_, error, message);
      assert.same(iterator.returnCalls, 1, `${ message }: closed once`);
    });
  }

  return closes(() => { throw error; }, 'mapper exception').then(() => {
    return closes(() => Promise.reject(error), 'mapper rejection');
  });
});

QUnit.test('AsyncIterator#map, thenable results of the callback', assert => {
  const { map } = AsyncIterator.prototype;
  return checkThenableResults(assert, (iterator, callback) => map.call(iterator, callback).next());
});

QUnit.test('AsyncIterator#map, non-thenable results of the callback', assert => {
  const { map } = AsyncIterator.prototype;
  // eslint-disable-next-line unicorn/no-thenable -- required for testing
  const object = { then: 42 };
  return checkNonThenableResults(assert, (iterator, callback) => map.call(iterator, callback).next()).then(() => {
    return map.call(createIterator([1, 2]), it => it === 1 ? Promise.resolve(it) : object).toArray();
  }).then(results => {
    assert.same(results.length, 2, 'number of results');
    assert.same(results[0], 1, 'result of a promise');
    assert.same(results[1], object, 'the same object');
  });
});

QUnit.test('AsyncIterator#map, overlapping next() calls', assert => {
  const { map } = AsyncIterator.prototype;
  const resolvers = [];
  const helper = map.call(createIterator([1, 2]), it => new Promise(resolve => {
    resolvers.push(() => resolve(it * 2));
    // no mapper result is available before both calls
    if (resolvers.length === 2) for (const callback of resolvers) callback();
  }));
  const requests = [helper.next(), helper.next()];
  // Keep the regression bounded if the calls are not concurrent.
  let timer;
  const fallback = new Promise(resolve => { timer = setTimeout(() => resolve('not concurrent'), 1e3); });
  return Promise.race([Promise.all(requests), fallback]).then(results => {
    clearTimeout(timer);
    assert.deepEqual(results, [{ value: 2, done: false }, { value: 4, done: false }]);
  });
});

QUnit.test('AsyncIterator#map, overlapping next() calls, reads settle out of order', assert => {
  const { map } = AsyncIterator.prototype;
  const helper = map.call(createReorderedAsyncIterator([1, 2, 3], 0, 3), (it, counter) => `${ it }: ${ counter }`);
  return Promise.all([helper.next(), helper.next(), helper.next()]).then(results => {
    assert.deepEqual(results, [
      { value: '1: 0', done: false },
      { value: '2: 1', done: false },
      { value: '3: 2', done: false },
    ], 'counters correspond to the order of elements');
  });
});

QUnit.test('AsyncIterator#map, the source is closed only once', assert => {
  const { map } = AsyncIterator.prototype;
  const error = new Error('callback');

  function check(returnInCallback, message) {
    let closed = 0;
    const helper = map.call(createIterator([1, 2], {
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

if (HAS_FALSY_CALLABLE) QUnit.test('AsyncIterator#map, document.all as `then` of a result', assert => {
  const { map } = AsyncIterator.prototype;
  function avoid() {
    assert.avoid('document.all as `then` never settles a promise');
  }
  // eslint-disable-next-line unicorn/no-thenable -- required for testing
  map.call(createIterator([1]), () => ({ then: document.all })).next().then(avoid, avoid);
  // completes later than the first helper would do
  return map.call(createIterator([1, 2]), it => it).toArray().then(result => {
    assert.arrayEqual(result, [1, 2]);
  });
});
