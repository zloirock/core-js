import { RHINO_UNDEFINED_RECEIVER_BUG, STRICT_CALL } from '../helpers/constants.js';
import { createIterator } from '../helpers/helpers.js';

import Iterator from '@core-js/pure/es/iterator';

QUnit.test('Iterator#drop', assert => {
  const { drop } = Iterator.prototype;

  assert.isFunction(drop);
  assert.arity(drop, 1);
  assert.name(drop, 'drop');
  assert.nonEnumerable(Iterator.prototype, 'drop');

  assert.arrayEqual(drop.call(createIterator([1, 2, 3]), 1).toArray(), [2, 3], 'basic functionality');
  assert.arrayEqual(drop.call(createIterator([1, 2, 3]), 1.5).toArray(), [2, 3], 'float');
  assert.arrayEqual(drop.call(createIterator([1, 2, 3]), 4).toArray(), [], 'big');
  assert.arrayEqual(drop.call(createIterator([1, 2, 3]), 0).toArray(), [1, 2, 3], 'zero');
  assert.arrayEqual(drop.call(createIterator([1, 2, 3]), Infinity).toArray(), [], Infinity);

  if (!RHINO_UNDEFINED_RECEIVER_BUG) assert.throws(() => drop.call(undefined, 1), TypeError);
  if (STRICT_CALL) assert.throws(() => drop.call(null, 1), TypeError);

  assert.throws(() => drop.call({}, 1).next(), TypeError);
  assert.throws(() => drop.call([], 1).next(), TypeError);
  assert.throws(() => drop.call(createIterator([1, 2, 3]), -1), RangeError, 'negative');
  for (const limit of [NaN, -1, -Infinity, 0x20000000000000]) {
    const it = createIterator([1], { return() { this.closed = true; } });
    assert.throws(() => drop.call(it, limit), RangeError, `${ limit }`);
    assert.true(it.closed, `drop closes iterator on ${ limit }`);
  }
  // .return() on wrapper propagates to underlying iterator
  {
    let returnCount = 0;
    const it2 = createIterator([1, 2, 3], {
      return() {
        returnCount++;
        return { done: true, value: undefined };
      },
    });
    const dropped = drop.call(it2, 1);
    dropped.next();
    dropped.return();
    assert.same(returnCount, 1, '.return() on dropped iterator propagates to underlying');
  }

  // https://issues.chromium.org/issues/336839115
  const invalid = drop.call({ next: null }, 0);
  assert.throws(() => invalid.next(), TypeError, '`next` is validated lazily');
});
