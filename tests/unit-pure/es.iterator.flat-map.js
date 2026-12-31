import { PLAIN_CALL_THIS, RHINO_UNDEFINED_RECEIVER_BUG, STRICT_CALL } from '../helpers/constants.js';
import { createIterator, createIterable } from '../helpers/helpers.js';

import Iterator from '@core-js/pure/es/iterator';
import Map from '@core-js/pure/es/map';
import values from '@core-js/pure/es/array/values';
import defineProperty from '@core-js/pure/es/object/define-property';

QUnit.test('Iterator#flatMap', assert => {
  const { flatMap, find } = Iterator.prototype;

  assert.isFunction(flatMap);
  assert.arity(flatMap, 1);
  assert.name(flatMap, 'flatMap');
  assert.nonEnumerable(Iterator.prototype, 'flatMap');

  assert.arrayEqual(
    flatMap.call(createIterator([1, [], 2, createIterable([3, 4]), [5, 6]]), it => typeof it == 'number' ? [-it] : it).toArray(),
    [-1, -2, 3, 4, 5, 6],
    'basic functionality',
  );
  assert.arrayEqual(flatMap.call(createIterator([1, 2, 3]), (it, counter) => [counter]).toArray(), [0, 1, 2], 'counter incremented');
  flatMap.call(createIterator([1]), function (arg, counter) {
    assert.same(this, PLAIN_CALL_THIS, 'this');
    assert.same(arguments.length, 2, 'arguments length');
    assert.same(arg, 1, 'argument');
    assert.same(counter, 0, 'counter');
    return [arg];
  }).toArray();

  // Should not throw an error for an iterator without `return` method. Fixed in Safari 26.2
  // https://bugs.webkit.org/show_bug.cgi?id=297532
  assert.notThrows(() => {
    const iter = flatMap.call(new Map([[4, 5]]).entries(), v => v);
    iter.next();
    iter.return();
  }, 'iterator without `return` method');

  assert.same(find.call(flatMap.call(values([1]), () => [1]), () => true), 1, 'iterator without `return` method #2');

  if (!RHINO_UNDEFINED_RECEIVER_BUG) assert.throws(() => flatMap.call(undefined, () => { /* empty */ }), TypeError);
  if (STRICT_CALL) assert.throws(() => flatMap.call(null, () => { /* empty */ }), TypeError);

  assert.throws(() => flatMap.call(createIterator([1]), it => it).next(), TypeError);
  assert.throws(() => flatMap.call({}, () => { /* empty */ }).next(), TypeError);
  assert.throws(() => flatMap.call([], () => { /* empty */ }).next(), TypeError);
  assert.throws(() => flatMap.call(createIterator([1]), undefined), TypeError);
  assert.throws(() => flatMap.call(createIterator([1]), null), TypeError);
  const it = createIterator([1], { return() { this.closed = true; } });
  assert.throws(() => flatMap.call(it, {}), TypeError);
  assert.true(it.closed, 'flatMap closes iterator on validation error');
  // https://issues.chromium.org/issues/336839115
  const invalid = flatMap.call({ next: null }, () => { /* empty */ });
  assert.throws(() => invalid.next(), TypeError, '`next` is validated lazily');

  // source iterator closed on mapper error during execution
  const closableSource = createIterator([1, 2, 3], {
    return() {
      closableSource.closed = true;
      return { value: undefined, done: true };
    },
  });
  const errorIter = flatMap.call(closableSource, () => { throw 42; });
  assert.throws(() => errorIter.next(), 'mapper error propagates');
  assert.true(closableSource.closed, 'source iterator closed on mapper error during execution');
});

QUnit.test('Iterator#flatMap, closing of iterators', assert => {
  const { flatMap } = Iterator.prototype;
  const error = new Error('inner');
  let closed;

  function createHelper(mapper) {
    closed = [];
    return flatMap.call(createIterator([1], {
      return() {
        closed.push('source');
        return {};
      },
    }), mapper);
  }

  function closeInner() {
    closed.push('inner');
    return {};
  }

  const string = createHelper(() => 'ab');
  assert.throws(() => string.next(), TypeError, 'mapper result is a string');
  assert.deepEqual(closed, ['source'], 'source is closed if mapper result is a string');

  const throwingNext = createHelper(() => createIterator([], { next() { throw error; }, return: closeInner }));
  assert.throws(() => throwingNext.next(), thrown => thrown === error, 'error of inner `next` propagates');
  assert.deepEqual(closed, ['source'], 'only source is closed on error of inner `next`');

  const active = createHelper(() => createIterator([1], { return: closeInner }));
  active.next();
  assert.deepEqual(active.return(), { value: undefined, done: true }, '.return with active inner iterator result');
  assert.deepEqual(closed, ['inner', 'source'], '.return closes inner iterator, then source');

  const throwingReturn = createHelper(() => createIterator([1], {
    return() {
      closed.push('inner');
      throw error;
    },
  }));
  throwingReturn.next();
  assert.throws(() => throwingReturn.return(), thrown => thrown === error, 'error of inner `return` propagates');
  assert.deepEqual(closed, ['inner', 'source'], 'source is closed on error of inner `return`');
});

QUnit.test('Iterator#flatMap, throwing source value getter', assert => {
  const { flatMap } = Iterator.prototype;
  const error = new Error('value');
  let returnCalls = 0;
  const iterator = flatMap.call(createIterator([], {
    next() {
      return defineProperty({ done: false }, 'value', {
        get() { throw error; },
      });
    },
    return() {
      returnCalls++;
      return {};
    },
  }), () => assert.avoid('mapper should not be called'));
  assert.throws(() => iterator.next(), thrown => thrown === error, 'original error propagates');
  assert.same(returnCalls, 0, 'source is not closed on its own value error');
  assert.deepEqual(iterator.next(), { value: undefined, done: true }, 'completed after the error');
  iterator.return();
  assert.same(returnCalls, 0, 'completed helper does not close the source');
});
