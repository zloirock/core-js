import { checkSetLikeKeysProtocol, createIterator, createSetLike } from '../helpers/helpers.js';

import from from '@core-js/pure/es/array/from';
import Set from '@core-js/pure/es/set';

QUnit.test('Set#union', assert => {
  const { union } = Set.prototype;

  assert.isFunction(union);
  assert.arity(union, 1);
  assert.name(union, 'union');
  assert.nonEnumerable(Set.prototype, 'union');

  const set = new Set([1]);
  assert.notSame(set.union(new Set()), set);

  assert.deepEqual(from(new Set([1, 2, 3]).union(new Set([4, 5]))), [1, 2, 3, 4, 5]);
  assert.deepEqual(from(new Set([1, 2, 3]).union(new Set([3, 4]))), [1, 2, 3, 4]);
  assert.deepEqual(from(new Set([1, 2, 3]).union(createSetLike([4, 5]))), [1, 2, 3, 4, 5]);
  assert.deepEqual(from(new Set([1, 2, 3]).union(createSetLike([3, 4]))), [1, 2, 3, 4]);

  assert.throws(() => new Set([1, 2, 3]).union(), TypeError);
  assert.throws(() => new Set().union([1, 2, 3]), TypeError);

  assert.throws(() => new Set().union({
    size: -Infinity,
    has() {
      return true;
    },
    keys() {
      throw new Error('Unexpected call to |keys| method');
    },
  }), RangeError);

  assert.throws(() => union.call({}, new Set()), TypeError);
  assert.throws(() => union.call({}, { get size() { throw new RangeError('Unexpected size access'); } }), TypeError);
  assert.throws(() => union.call(undefined, new Set()), TypeError);
  assert.throws(() => union.call(null, new Set()), TypeError);

  {
    // Should get iterator record of a set-like object before cloning this
    // https://bugs.webkit.org/show_bug.cgi?id=289430
    const baseSet = new Set();
    const setLike = {
      size: 0,
      has() { return true; },
      keys() {
        return Object.defineProperty({}, 'next', { get() {
          baseSet.clear();
          baseSet.add(4);
          return function () {
            return { done: true };
          };
        } });
      },
    };
    assert.deepEqual(from(baseSet.union(setLike)), [4]);
  }
});

QUnit.test('Set#union rejects non-object iterator results', assert => {
  for (const primitive of [undefined, null, false, 1, 'foo']) {
    let nextCalls = 0;
    let returnCalls = 0;
    const setLike = createSetLike([]);
    setLike.keys = () => createIterator([], {
      next() {
        return ++nextCalls === 1 ? primitive : { done: true };
      },
      return() {
        returnCalls++;
        return {};
      },
    });
    assert.throws(() => new Set().union(setLike), TypeError, 'rejects a non-object iterator result');
    assert.same(nextCalls, 1, 'does not advance after an invalid result');
    assert.same(returnCalls, 0, 'does not close the iterator');
  }
});

// https://bugs.webkit.org/show_bug.cgi?id=280952
// https://bugs.webkit.org/show_bug.cgi?id=309961
QUnit.test('Set#union, the keys protocol of a set-like object', assert => {
  checkSetLikeKeysProtocol(assert, setLike => new Set([1]).union(setLike));
});
