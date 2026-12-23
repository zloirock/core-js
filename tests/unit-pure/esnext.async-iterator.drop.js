import { STRICT } from '../helpers/constants.js';
import { checkIteratorStepErrorsAsync, createIterator, createReorderedAsyncIterator } from '../helpers/helpers.js';

import Promise from 'core-js-pure/es/promise';
import AsyncIterator from 'core-js-pure/actual/async-iterator';
import Symbol from 'core-js-pure/es/symbol';

QUnit.test('AsyncIterator#drop', assert => {
  const { drop } = AsyncIterator.prototype;

  assert.isFunction(drop);
  assert.arity(drop, 1);
  assert.name(drop, 'drop');
  assert.nonEnumerable(AsyncIterator.prototype, 'drop');

  if (STRICT) {
    assert.throws(() => drop.call(undefined, 1), TypeError);
    assert.throws(() => drop.call(null, 1), TypeError);
  }

  assert.throws(() => drop.call(createIterator([1, 2, 3]), -1), RangeError, 'negative');
  assert.throws(() => drop.call(createIterator([1, 2, 3]), NaN), RangeError, 'NaN');

  return drop.call(createIterator([1, 2, 3]), 1).toArray().then(it => {
    assert.arrayEqual(it, [2, 3], 'basic functionality');
    return drop.call(createIterator([1, 2, 3]), 1.5).toArray();
  }).then(it => {
    assert.arrayEqual(it, [2, 3], 'float');
    return drop.call(createIterator([1, 2, 3]), 4).toArray();
  }).then(it => {
    assert.arrayEqual(it, [], 'big');
    return drop.call(createIterator([1, 2, 3]), 0).toArray();
  }).then(it => {
    assert.arrayEqual(it, [1, 2, 3], 'zero');
  });
});

QUnit.test('AsyncIterator#drop, errors of the source', assert => {
  const { drop } = AsyncIterator.prototype;
  return checkIteratorStepErrorsAsync(assert, iterable => drop.call(iterable[Symbol.iterator](), 0).next());
});

QUnit.test('AsyncIterator#drop, an error of the source while skipping', assert => {
  const { drop } = AsyncIterator.prototype;
  const error = new Error('source');
  let reads = 0;
  const helper = drop.call({
    next() {
      reads++;
      return Promise.reject(error);
    },
  }, 2);
  const requests = [helper.next(), helper.next()];
  return requests[0].then(() => {
    assert.avoid();
  }, error_ => {
    assert.same(error_, error, 'the first request is rejected');
    return requests[1];
  }).then(result => {
    assert.deepEqual(result, { value: undefined, done: true }, 'the waiting request');
    assert.same(reads, 1, 'the source is not read after the error');
  });
});

QUnit.test('AsyncIterator#drop, overlapping next() calls', assert => {
  const { drop } = AsyncIterator.prototype;

  // values correspond to the order of requests, and there are no values after the end
  function check(elements, argument, expected, message) {
    const helper = drop.call(createIterator(elements), argument);
    const requests = [];
    const results = [];
    for (let i = 0; i < expected.length + 2; i++) {
      requests.push(helper.next());
      results.push(i < expected.length ? { value: expected[i], done: false } : { value: undefined, done: true });
    }
    return Promise.all(requests).then(it => assert.deepEqual(it, results, message));
  }

  return Promise.all([
    check([1, 2, 3], 1, [2, 3], '1'),
    check([1, 2, 3, 4], 3, [4], '3'),
    check([1, 2], 4, [], 'big'),
  ]);
});

QUnit.test('AsyncIterator#drop, overlapping next() calls, reads settle out of order', assert => {
  const { drop } = AsyncIterator.prototype;

  function check(argument, message) {
    // items are skipped one by one, the rest are read at once
    const helper = drop.call(createReorderedAsyncIterator([1, 2, 3, 4], argument, 4), argument);
    const requests = [];
    const expected = [];
    for (let i = argument; i < 4; i++) {
      requests.push(helper.next());
      expected.push({ value: i + 1, done: false });
    }
    return Promise.all(requests).then(results => assert.deepEqual(results, expected, message));
  }

  return Promise.all([
    check(0, 'nothing to skip'),
    check(1, 'one'),
    check(2, 'two'),
  ]);
});

QUnit.test('AsyncIterator#drop, a request right after skipping does not overtake waiting ones', assert => {
  const { drop } = AsyncIterator.prototype;
  const iterator = createIterator([1, 2, 3, 4]);
  const { next } = iterator;
  let reads = 0;
  let last;
  iterator.next = () => {
    const result = next();
    if (++reads === 2) last = helper.next();
    return result;
  };
  const helper = drop.call(iterator, 1);
  return Promise.all([helper.next(), helper.next()]).then(results => {
    assert.deepEqual(results, [{ value: 2, done: false }, { value: 3, done: false }], 'waiting requests');
    return last;
  }).then(result => {
    assert.deepEqual(result, { value: 4, done: false }, 'the next request');
  });
});

QUnit.test('AsyncIterator#drop, return() during a pending next() call', assert => {
  const { drop } = AsyncIterator.prototype;
  let reads = 0;
  let closed = 0;
  const helper = drop.call({
    next() {
      // Keep the regression bounded if the closed source is read.
      return ++reads < 5 ? { value: reads, done: false } : { value: undefined, done: true };
    },
    return() {
      closed++;
      return { done: true };
    },
  }, 4);
  const requests = [helper.next(), helper.next(), helper.return(), helper.next()];
  const before = reads;
  assert.same(closed, 1, 'does not wait for the pending request');
  return Promise.all(requests).then(results => {
    for (const result of results) assert.deepEqual(result, { value: undefined, done: true });
    assert.same(reads, before, 'the closed source is not read');
    assert.same(closed, 1, 'closed once');
  });
});
