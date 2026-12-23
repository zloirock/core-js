import { STRICT } from '../helpers/constants.js';
import { createIterator } from '../helpers/helpers.js';

import Iterator from 'core-js-pure/full/iterator';

QUnit.test('Iterator#indexed', assert => {
  const { indexed } = Iterator.prototype;

  assert.isFunction(indexed);
  assert.name(indexed, 'indexed');
  assert.arity(indexed, 0);
  assert.nonEnumerable(Iterator.prototype, 'indexed');

  assert.deepEqual(indexed.call(createIterator(['a', 'b', 'c'])).toArray(), [[0, 'a'], [1, 'b'], [2, 'c']], 'basic functionality');

  if (STRICT) {
    assert.throws(() => indexed.call(undefined), TypeError);
    assert.throws(() => indexed.call(null), TypeError);
  }

  assert.throws(() => indexed.call({}).next(), TypeError);
  assert.throws(() => indexed.call([]).next(), TypeError);
});
