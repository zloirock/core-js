import { DESCRIPTORS } from '../helpers/constants.js';
import { checkSetLikeKeysProtocol, createIterable, createSetLike } from '../helpers/helpers.js';

import from from 'core-js-pure/es/array/from';
import defineProperty from 'core-js-pure/es/object/define-property';
// TODO: use /es/ in core-js@4
import Set from 'core-js-pure/full/set';

QUnit.test('Set#symmetricDifference', assert => {
  const { symmetricDifference } = Set.prototype;

  assert.isFunction(symmetricDifference);
  assert.arity(symmetricDifference, 1);
  assert.name(symmetricDifference, 'symmetricDifference');
  assert.nonEnumerable(Set.prototype, 'symmetricDifference');

  const set = new Set([1]);
  assert.notSame(set.symmetricDifference(new Set()), set);

  assert.deepEqual(from(new Set([1, 2, 3]).symmetricDifference(new Set([4, 5]))), [1, 2, 3, 4, 5]);
  assert.deepEqual(from(new Set([1, 2, 3]).symmetricDifference(new Set([3, 4]))), [1, 2, 4]);
  assert.deepEqual(from(new Set([1, 2, 3]).symmetricDifference(createSetLike([4, 5]))), [1, 2, 3, 4, 5]);
  assert.deepEqual(from(new Set([1, 2, 3]).symmetricDifference(createSetLike([3, 4]))), [1, 2, 4]);

  // TODO: drop from core-js@4
  assert.deepEqual(from(new Set([1, 2, 3]).symmetricDifference([4, 5])), [1, 2, 3, 4, 5]);
  assert.deepEqual(from(new Set([1, 2, 3]).symmetricDifference([3, 4])), [1, 2, 4]);
  assert.deepEqual(from(new Set([1, 2, 3]).symmetricDifference(createIterable([4, 5]))), [1, 2, 3, 4, 5]);
  assert.deepEqual(from(new Set([1, 2, 3]).symmetricDifference(createIterable([3, 4]))), [1, 2, 4]);

  assert.throws(() => new Set([1, 2, 3]).symmetricDifference(), TypeError);

  assert.throws(() => new Set().symmetricDifference({
    size: -Infinity,
    has() {
      return true;
    },
    keys() {
      throw new Error('Unexpected call to |keys| method');
    },
  }), RangeError);

  assert.throws(() => symmetricDifference.call({}, [1, 2, 3]), TypeError);
  assert.throws(() => symmetricDifference.call(undefined, [1, 2, 3]), TypeError);
  assert.throws(() => symmetricDifference.call(null, [1, 2, 3]), TypeError);

  // Duplicate keys in other's iterator: value present in O should be removed idempotently
  {
    const baseSet = new Set([1, 2, 3]);
    const setLike = {
      size: 2,
      has() { return false; },
      keys() {
        const vals = [2, 2];
        let i = 0;
        return { next() { return i < vals.length ? { done: false, value: vals[i++] } : { done: true }; } };
      },
    };
    assert.deepEqual(from(baseSet.symmetricDifference(setLike)), [1, 3]);
  }

  {
    // https://github.com/WebKit/WebKit/pull/27264/files#diff-7bdbbad7ceaa222787994f2db702dd45403fa98e14d6270aa65aaf09754dcfe0R8
    const baseSet = new Set(['a', 'b', 'c', 'd', 'e']);
    const values = ['f', 'g', 'h', 'i', 'j'];
    const setLike = {
      size: values.length,
      has() { return true; },
      keys() {
        let index = 0;
        return {
          next() {
            const done = index >= values.length;
            if (!baseSet.has('f')) baseSet.add('f');
            return { done, value: values[index++] };
          },
        };
      },
    };
    assert.deepEqual(from(baseSet.symmetricDifference(setLike)), ['a', 'b', 'c', 'd', 'e', 'g', 'h', 'i', 'j']);
  }

  if (DESCRIPTORS) {
    // Should get iterator record of a set-like object before cloning this
    // https://bugs.webkit.org/show_bug.cgi?id=289430
    const baseSet = new Set();
    const setLike = {
      size: 0,
      has() { return true; },
      keys() {
        return defineProperty({}, 'next', { get() {
          baseSet.clear();
          baseSet.add(4);
          return function () {
            return { done: true };
          };
        } });
      },
    };
    assert.deepEqual(from(baseSet.symmetricDifference(setLike)), [4]);
  }
});

// https://bugs.webkit.org/show_bug.cgi?id=280952
// https://bugs.webkit.org/show_bug.cgi?id=309961
QUnit.test('Set#symmetricDifference, the keys protocol of a set-like object', assert => {
  checkSetLikeKeysProtocol(assert, setLike => new Set([1]).symmetricDifference(setLike));
});
