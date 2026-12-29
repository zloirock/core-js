import { RHINO_UNDEFINED_RECEIVER_BUG, STRICT_CALL } from '../helpers/constants.js';
import { createIterator } from '../helpers/helpers.js';

import Iterator from '@core-js/pure/es/iterator';

QUnit.test('Iterator#take', assert => {
  const { take } = Iterator.prototype;

  assert.isFunction(take);
  assert.arity(take, 1);
  assert.name(take, 'take');
  assert.nonEnumerable(Iterator.prototype, 'take');

  assert.arrayEqual(take.call(createIterator([1, 2, 3]), 2).toArray(), [1, 2], 'basic functionality');
  assert.arrayEqual(take.call(createIterator([1, 2, 3]), 1.5).toArray(), [1], 'float');
  assert.arrayEqual(take.call(createIterator([1, 2, 3]), 4).toArray(), [1, 2, 3], 'big');
  assert.arrayEqual(take.call(createIterator([1, 2, 3]), 0).toArray(), [], 'zero');
  assert.arrayEqual(take.call(createIterator([1, 2, 3]), Infinity).toArray(), [1, 2, 3], 'Infinity');

  if (!RHINO_UNDEFINED_RECEIVER_BUG) assert.throws(() => take.call(undefined, 1), TypeError);
  if (STRICT_CALL) assert.throws(() => take.call(null, 1), TypeError);

  assert.throws(() => take.call({}, 1).next(), TypeError);
  assert.throws(() => take.call([], 1).next(), TypeError);
  assert.throws(() => take.call(createIterator([1, 2, 3]), -1), RangeError, 'negative');
  for (const limit of [NaN, -1, -Infinity, 0x20000000000000]) {
    const it = createIterator([1], { return() { this.closed = true; } });
    assert.throws(() => take.call(it, limit), RangeError, `${ limit }`);
    assert.true(it.closed, `take closes iterator on ${ limit }`);
  }
  const limited = createIterator([1, 2, 3], {
    return() {
      this.closed = true;
      return {};
    },
  });
  assert.arrayEqual(take.call(limited, 2).toArray(), [1, 2], 'limited');
  assert.true(limited.closed, 'take closes iterator when the limit is reached');
  // .return() on wrapper propagates to underlying iterator
  {
    let returnCount = 0;
    const it2 = createIterator([1, 2, 3], {
      return() {
        returnCount++;
        return { done: true, value: undefined };
      },
    });
    const taken = take.call(it2, 2);
    taken.next();
    taken.return();
    assert.same(returnCount, 1, '.return() on taken iterator propagates to underlying');
  }

  // https://issues.chromium.org/issues/336839115
  const invalid = take.call({ next: null }, 1);
  assert.throws(() => invalid.next(), TypeError, '`next` is validated lazily');
});
