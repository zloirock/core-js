import { RHINO_BOXES_PRIMITIVE_RECEIVER, RHINO_UNDEFINED_RECEIVER_BUG, STRICT_CALL } from '../helpers/constants.js';
import { createIterator, observableReturn, withIndexSetter } from '../helpers/helpers.js';

import Iterator from '@core-js/pure/es/iterator';
import from from '@core-js/pure/es/array/from';

QUnit.test('Iterator#windows', assert => {
  const { windows } = Iterator.prototype;
  assert.isFunction(windows);
  assert.arity(windows, 1);
  assert.name(windows, 'windows');
  assert.nonEnumerable(Iterator.prototype, 'windows');

  assert.arrayEqual(from(windows.call(createIterator([1, 2, 3]), 2)), [[1, 2], [2, 3]], 'basic functionality #1');
  assert.arrayEqual(from(windows.call(createIterator([1, 2, 3, 4]), 2)), [[1, 2], [2, 3], [3, 4]], 'basic functionality #2');
  assert.arrayEqual(from(windows.call(createIterator([1, 2]), 3)), [], 'basic functionality #3');
  assert.arrayEqual(from(windows.call(createIterator([]), 2)), [], 'basic functionality on empty iterable');

  assert.arrayEqual(from(windows.call(createIterator([1, 2]), 3, 'only-full')), [], 'undersized #1');
  assert.arrayEqual(from(windows.call(createIterator([1, 2]), 3, 'allow-partial')), [[1, 2]], 'undersized #2');

  const it = createIterator([1, 2, 3]);
  const result = windows.call(it, 3);
  assert.isIterable(result, 'returns iterable');
  assert.isIterator(result, 'returns iterator');
  assert.true(result instanceof Iterator, 'returns iterator');
  assert.deepEqual(result.next(), { done: false, value: [1, 2, 3] }, '.next with active inner iterator result');
  assert.deepEqual(result.return(), { done: true, value: undefined }, '.return with active inner iterator result');
  assert.deepEqual(result.next(), { done: true, value: undefined }, '.next on closed iterator');

  if (!RHINO_BOXES_PRIMITIVE_RECEIVER) {
    assert.throws(() => windows.call('', 1), TypeError, 'iterable non-object this');
    assert.throws(() => windows.call(5, 1), TypeError, 'non-iterable-object this #3');
  }
  if (!RHINO_UNDEFINED_RECEIVER_BUG) assert.throws(() => windows.call(undefined, 1), TypeError, 'non-iterable-object this #1');
  if (STRICT_CALL) assert.throws(() => windows.call(null, 1), TypeError, 'non-iterable-object this #2');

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
    assert.throws(() => windows.call(source, size), error, `throws on ${ size }`);
    assert.same(source.returnCalls, 1, `iterator closed on ${ size }`);
  }

  for (const undersized of [null, 'allowpartial']) {
    const source = createIterator([1], observableReturn);
    assert.throws(() => windows.call(source, 2, undersized), TypeError, `throws on \`undersized\` ${ undersized }`);
    assert.same(source.returnCalls, 1, `iterator closed on \`undersized\` ${ undersized }`);
  }

  // windows should return independent copies (not the same buffer)
  {
    const iter = windows.call(createIterator([1, 2, 3, 4, 5]), 3);
    const w1 = iter.next().value;
    assert.deepEqual(w1, [1, 2, 3], 'window 1');
    w1[1] = 99;
    const w2 = iter.next().value;
    assert.deepEqual(w2, [2, 3, 4], 'window 2 not affected by mutation of window 1');
  }
});

QUnit.test('Iterator#windows with an exhausted source', assert => {
  for (const undersized of ['only-full', 'allow-partial']) for (const method of ['next', 'return']) {
    let nextCalls = 0;
    let returnCalls = 0;
    const iterator = {
      next() {
        return { value: ++nextCalls, done: nextCalls > 2 };
      },
      return() {
        returnCalls++;
        return { done: true, value: undefined };
      },
    };
    const windowed = Iterator.prototype.windows.call(iterator, 3, undersized);
    assert.deepEqual(windowed.next(), undersized === 'only-full' ? { done: true, value: undefined } : { done: false, value: [1, 2] }, undersized);
    assert.deepEqual(windowed[method](), { done: true, value: undefined }, `${ undersized }, ${ method } after exhausting the source`);
    assert.same(nextCalls, 3, `${ undersized }, does not call next on the exhausted source`);
    assert.same(returnCalls, 0, `${ undersized }, does not call return on the exhausted source`);
  }
});

QUnit.test('Iterator#windows copies a partial window over inherited setters', assert => {
  const result = withIndexSetter(assert, install => {
    let count = 0;
    const iterator = {
      next() {
        if (count < 2) return { value: ++count, done: false };
        install();
        return { done: true };
      },
    };
    return Iterator.prototype.windows.call(iterator, 3, 'allow-partial').next().value;
  });
  assert.arrayEqual(result, [1, 2]);
});
