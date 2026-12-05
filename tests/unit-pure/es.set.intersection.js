import { checkSetLikeKeysProtocol, createIterable, createIterator, createSetLike } from '../helpers/helpers.js';

import from from 'core-js-pure/es/array/from';
// TODO: use /es/ in core-js@4
import Set from 'core-js-pure/full/set';

QUnit.test('Set#intersection', assert => {
  const { intersection } = Set.prototype;

  assert.isFunction(intersection);
  assert.arity(intersection, 1);
  assert.name(intersection, 'intersection');
  assert.nonEnumerable(Set.prototype, 'intersection');

  const set = new Set([1]);
  assert.notSame(set.intersection(new Set()), set);

  assert.deepEqual(from(new Set([1, 2, 3]).intersection(new Set([4, 5]))), []);
  assert.deepEqual(from(new Set([1, 2, 3]).intersection(new Set([2, 3, 4]))), [2, 3]);
  assert.deepEqual(from(new Set([1, 2, 3]).intersection(createSetLike([4, 5]))), []);
  assert.deepEqual(from(new Set([1, 2, 3]).intersection(createSetLike([2, 3, 4]))), [2, 3]);

  assert.deepEqual(from(new Set([1, 2, 3]).intersection(new Set([3, 2]))), [3, 2]);
  assert.deepEqual(from(new Set([1, 2, 3]).intersection(new Set([3, 2, 1]))), [1, 2, 3]);
  assert.deepEqual(from(new Set([1, 2, 3]).intersection(new Set([3, 2, 1, 0]))), [1, 2, 3]);
  assert.deepEqual(from(new Set([1, 2, 3]).intersection(createSetLike([3, 2]))), [3, 2]);
  assert.deepEqual(from(new Set([1, 2, 3]).intersection(createSetLike([3, 2, 1]))), [1, 2, 3]);
  assert.deepEqual(from(new Set([1, 2, 3]).intersection(createSetLike([3, 2, 1, 0]))), [1, 2, 3]);

  // TODO: drop from core-js@4
  assert.deepEqual(from(new Set([1, 2, 3]).intersection([4, 5])), []);
  assert.deepEqual(from(new Set([1, 2, 3]).intersection([2, 3, 4])), [2, 3]);
  assert.deepEqual(from(new Set([1, 2, 3]).intersection(createIterable([2, 3, 4]))), [2, 3]);

  // https://issues.chromium.org/issues/365705851
  for (const size of [Infinity, 2 ** 32]) {
    assert.deepEqual(from(new Set([42, 43]).intersection({
      size,
      has() {
        return true;
      },
      keys() {
        throw new Error('Unexpected call to |keys| method');
      },
    })), [42, 43]);
  }

  assert.throws(() => new Set().intersection({
    size: -Infinity,
    has() {
      return true;
    },
    keys() {
      throw new Error('Unexpected call to |keys| method');
    },
  }), RangeError);

  const s1 = new Set([1, 2, 3]);
  assert.deepEqual(from(s1.intersection({
    size: 10,
    has(v) { s1.delete(v + 1); return true; },
    keys() { throw new Error('Unexpected call to |keys| method'); },
  })), [1, 3], 'elements removed by has() before they are reached are skipped');

  const s2 = new Set([1, 2, 3]);
  assert.deepEqual(from(s2.intersection({
    size: 10,
    has(v) { s2.delete(v); return true; },
    keys() { throw new Error('Unexpected call to |keys| method'); },
  })), [1, 2, 3], 'an element removed by its own has() call is still included');

  assert.throws(() => new Set([1, 2, 3]).intersection(), TypeError);

  assert.throws(() => new Set([1, 2, 3]).intersection({
    size: NaN,
    has() { return true; },
    keys() { return createIterator([]); },
  }), TypeError, 'NaN size throws TypeError');

  assert.throws(() => new Set([1, 2, 3]).intersection({
    size: 4,
    has() { throw new TypeError('has error'); },
    keys() { return createIterator([]); },
  }), TypeError, 'has() error propagates');

  assert.throws(() => intersection.call({}, [1, 2, 3]), TypeError);
  assert.throws(() => intersection.call(undefined, [1, 2, 3]), TypeError);
  assert.throws(() => intersection.call(null, [1, 2, 3]), TypeError);
});

// https://bugs.webkit.org/show_bug.cgi?id=280952
// https://bugs.webkit.org/show_bug.cgi?id=309961
QUnit.test('Set#intersection, the keys protocol of a set-like object', assert => {
  checkSetLikeKeysProtocol(assert, setLike => new Set([1]).intersection(setLike));
});
