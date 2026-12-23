import { STRICT } from '../helpers/constants.js';
import { createIterator, createReorderedAsyncIterator } from '../helpers/helpers.js';

import AsyncIterator from 'core-js-pure/full/async-iterator';
import Promise from 'core-js-pure/es/promise';

QUnit.test('AsyncIterator#indexed', assert => {
  const { indexed } = AsyncIterator.prototype;

  assert.isFunction(indexed);
  assert.arity(indexed, 0);
  assert.name(indexed, 'indexed');
  assert.nonEnumerable(AsyncIterator.prototype, 'indexed');

  if (STRICT) {
    assert.throws(() => indexed.call(undefined, () => { /* empty */ }), TypeError);
    assert.throws(() => indexed.call(null, () => { /* empty */ }), TypeError);
  }

  return indexed.call(createIterator(['a', 'b', 'c'])).toArray().then(it => {
    assert.deepEqual(it, [[0, 'a'], [1, 'b'], [2, 'c']], 'basic functionality');
  });
});

QUnit.test('AsyncIterator#indexed, overlapping next() calls, reads settle out of order', assert => {
  const { indexed } = AsyncIterator.prototype;
  const helper = indexed.call(createReorderedAsyncIterator(['a', 'b'], 0, 2));
  return Promise.all([helper.next(), helper.next()]).then(results => {
    assert.deepEqual(results, [
      { value: [0, 'a'], done: false },
      { value: [1, 'b'], done: false },
    ]);
  });
});
