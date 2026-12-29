import { RHINO_BOXES_PRIMITIVE_RECEIVER, RHINO_UNDEFINED_RECEIVER_BUG, STRICT_CALL } from '../helpers/constants.js';
import { createIterator, observableReturn } from '../helpers/helpers.js';

import Iterator from '@core-js/pure/es/iterator';
import from from '@core-js/pure/es/array/from';

QUnit.test('Iterator#chunks', assert => {
  const { chunks } = Iterator.prototype;
  assert.isFunction(chunks);
  assert.arity(chunks, 1);
  assert.name(chunks, 'chunks');
  assert.nonEnumerable(Iterator.prototype, 'chunks');

  assert.arrayEqual(from(chunks.call(createIterator([1, 2, 3]), 2)), [[1, 2], [3]], 'basic functionality #1');
  assert.arrayEqual(from(chunks.call(createIterator([1, 2, 3, 4]), 2)), [[1, 2], [3, 4]], 'basic functionality #2');
  assert.arrayEqual(from(chunks.call(createIterator([]), 2)), [], 'basic functionality on empty iterable');

  const it = createIterator([1, 2, 3]);
  const result = chunks.call(it, 3);
  assert.isIterable(result, 'returns iterable');
  assert.isIterator(result, 'returns iterator');
  assert.true(result instanceof Iterator, 'returns iterator');
  assert.deepEqual(result.next(), { done: false, value: [1, 2, 3] }, '.next with active inner iterator result');
  assert.deepEqual(result.return(), { done: true, value: undefined }, '.return with active inner iterator result');
  assert.deepEqual(result.next(), { done: true, value: undefined }, '.next on closed iterator');

  if (!RHINO_BOXES_PRIMITIVE_RECEIVER) {
    assert.throws(() => chunks.call('', 1), TypeError, 'iterable non-object this');
    assert.throws(() => chunks.call(5, 1), TypeError, 'non-iterable-object this #3');
  }
  if (!RHINO_UNDEFINED_RECEIVER_BUG) assert.throws(() => chunks.call(undefined, 1), TypeError, 'non-iterable-object this #1');
  if (STRICT_CALL) assert.throws(() => chunks.call(null, 1), TypeError, 'non-iterable-object this #2');

  for (const [size, error] of [
    [undefined, TypeError],
    ['2', TypeError],
    [2.1, TypeError],
    [Infinity, TypeError],
    [-Infinity, TypeError],
    [0, RangeError],
    [-1, RangeError],
    [2 ** 32, RangeError],
  ]) {
    const source = createIterator([1, 2, 3], observableReturn);
    assert.throws(() => chunks.call(source, size), error, `throws on ${ size }`);
    assert.same(source.returnCalls, 1, `iterator closed on ${ size }`);
  }
});

QUnit.test('Iterator#chunks with an exhausted source', assert => {
  for (const length of [2, 3]) for (const method of ['next', 'return']) {
    let nextCalls = 0;
    let returnCalls = 0;
    const iterator = {
      next() {
        return { value: ++nextCalls, done: nextCalls > length };
      },
      return() {
        returnCalls++;
        return { done: true, value: undefined };
      },
    };
    const chunked = Iterator.prototype.chunks.call(iterator, 2);
    assert.deepEqual(chunked.next(), { done: false, value: [1, 2] }, 'full chunk');
    assert.deepEqual(chunked.next(), length === 2 ? { done: true, value: undefined } : { done: false, value: [3] }, 'exhausts the source');
    assert.deepEqual(chunked[method](), { done: true, value: undefined }, `${ method } after exhausting the source`);
    assert.deepEqual(chunked.next(), { done: true, value: undefined }, 'next on the completed helper');
    assert.deepEqual(chunked.return(), { done: true, value: undefined }, 'return on the completed helper');
    assert.same(nextCalls, length + 1, 'does not call next on the exhausted source');
    assert.same(returnCalls, 0, 'does not call return on the exhausted source');
  }
});
