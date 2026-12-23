import { STRICT } from '../helpers/constants.js';
import { createIterator, createReorderedAsyncIterator } from '../helpers/helpers.js';

import AsyncIterator from 'core-js-pure/full/async-iterator';
import Promise from 'core-js-pure/es/promise';

QUnit.test('AsyncIterator#asIndexedPairs', assert => {
  const { asIndexedPairs } = AsyncIterator.prototype;

  assert.isFunction(asIndexedPairs);
  assert.arity(asIndexedPairs, 0);
  assert.nonEnumerable(AsyncIterator.prototype, 'asIndexedPairs');

  if (STRICT) {
    assert.throws(() => asIndexedPairs.call(undefined, () => { /* empty */ }), TypeError);
    assert.throws(() => asIndexedPairs.call(null, () => { /* empty */ }), TypeError);
  }

  return asIndexedPairs.call(createIterator(['a', 'b', 'c'])).toArray().then(it => {
    assert.deepEqual(it, [[0, 'a'], [1, 'b'], [2, 'c']], 'basic functionality');
  });
});

QUnit.test('AsyncIterator#asIndexedPairs, overlapping next() calls, reads settle out of order', assert => {
  const { asIndexedPairs } = AsyncIterator.prototype;
  const helper = asIndexedPairs.call(createReorderedAsyncIterator(['a', 'b'], 0, 2));
  return Promise.all([helper.next(), helper.next()]).then(results => {
    assert.deepEqual(results, [
      { value: [0, 'a'], done: false },
      { value: [1, 'b'], done: false },
    ]);
  });
});
