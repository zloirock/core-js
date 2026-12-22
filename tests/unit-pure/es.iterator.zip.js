import {
  checkNoArraySpecies,
  createIterable,
  createIterator,
  observableReturn,
  withIndexSetter,
  withNonSpreadableArrays,
} from '../helpers/helpers.js';
import { DESCRIPTORS, GLOBAL } from '../helpers/constants.js';

import from from 'core-js-pure/es/array/from';
import defineProperty from 'core-js-pure/es/object/define-property';
import Iterator from 'core-js-pure/es/iterator';
import Symbol from 'core-js-pure/es/symbol';
import zip from 'core-js-pure/es/iterator/zip';

QUnit.test('Iterator.zip', assert => {
  assert.isFunction(zip);
  assert.arity(zip, 1);
  assert.name(zip, 'zip');

  let result = zip([[1, 2, 3], [4, 5, 6]]);
  assert.true(result instanceof Iterator, 'Iterator instance');
  assert.deepEqual(from(result), [[1, 4], [2, 5], [3, 6]]);
  result = zip([[1, 2, 3], [4, 5, 6, 7]]);
  assert.deepEqual(from(result), [[1, 4], [2, 5], [3, 6]]);
  result = zip([[1, 2, 3], [4, 5, 6, 7]], { mode: 'longest', padding: [9] });
  assert.deepEqual(from(result), [[1, 4], [2, 5], [3, 6], [9, 7]]);
  result = zip([[1, 2, 3, 4], [5, 6, 7]], { mode: 'longest', padding: [1, 9] });
  assert.deepEqual(from(result), [[1, 5], [2, 6], [3, 7], [4, 9]]);
  result = zip([[1, 2, 3], [4, 5, 6], [7, 8, 9]], { mode: 'strict' });
  assert.deepEqual(from(result), [[1, 4, 7], [2, 5, 8], [3, 6, 9]]);
  result = zip([[1, 2, 3], [4, 5, 6, 7]], { mode: 'strict' });
  assert.throws(() => from(result), TypeError);

  {
    const it1 = createIterator([1, 2], observableReturn);
    const it2 = createIterator([3, 4], observableReturn);
    result = zip([it1, it2]);
    assert.deepEqual([it1.called, it2.called], [false, false], 'zip is lazy');
    assert.deepEqual(result.next().value, [1, 3]);
    assert.deepEqual([it1.called, it2.called], [true, true], 'next advances both iterators');
    assert.deepEqual([it1.returnCalls, it2.returnCalls], [0, 0], 'keeps both iterators open after next');
    assert.deepEqual(result.return(), { done: true, value: undefined });
    assert.deepEqual(result.next(), { done: true, value: undefined });
    assert.same(it1.returnCalls, 1, 'first iterator return called');
    assert.same(it2.returnCalls, 1, 'second iterator return called');
  }

  {
    const longer = createIterator([1, 2, 3], observableReturn);
    const shorter = createIterator([4, 5], observableReturn);
    result = zip([longer, shorter], { mode: 'strict' });
    assert.throws(() => from(result), TypeError);
    assert.same(longer.returnCalls, 1, 'iterator return called #1');
    assert.same(shorter.returnCalls, 0, 'does not close the exhausted second iterator');
  }

  {
    const shorter = createIterator([1, 2], observableReturn);
    const longer = createIterator([3, 4, 5], observableReturn);
    result = zip([shorter, longer], { mode: 'strict' });
    assert.throws(() => from(result), TypeError);
    assert.same(longer.returnCalls, 1, 'iterator return called #2');
    assert.same(shorter.returnCalls, 0, 'does not close the exhausted first iterator');
  }

  {
    const it1 = createIterator([1, 2], { ...observableReturn, next() { throw new Error(); } });
    const it2 = createIterator([3, 4], observableReturn);
    result = zip([it1, it2]);
    assert.throws(() => from(result), Error);
    assert.same(it1.returnCalls, 0, 'does not close the iterator whose next throws');
    assert.same(it2.returnCalls, 1, 'iterator return called #4');
  }

  {
    const expectedError = new TypeError('strict next error');
    let it2calls = 0;
    const it2 = createIterator([2], {
      next() {
        if (it2calls++) throw expectedError;
        return { value: 2, done: false };
      },
    });
    result = zip([createIterator([1]), it2], { mode: 'strict' });
    result.next();
    let caught;
    try {
      result.next();
    } catch (error) {
      caught = error;
    }
    assert.same(caught, expectedError, 'strict mode propagates error from .next() during exhaustion check');
  }

  {
    const $result = zip([
      [0, 1, 2],
      [3, 4, 5, 6, 7],
      [8, 9],
    ], {
      mode: 'longest',
    });

    assert.deepEqual(from($result), [
      [0, 3, 8],
      [1, 4, 9],
      [2, 5, undefined],
      [undefined, 6, undefined],
      [undefined, 7, undefined],
    ]);
  }

  {
    const $result = zip([
      [0, 1, 2],
      [3, 4, 5, 6, 7],
      [8, 9],
    ], {
      mode: 'longest',
      padding: ['A', 'B', 'C'],
    });

    assert.deepEqual(from($result), [
      [0, 3, 8],
      [1, 4, 9],
      [2, 5, 'C'],
      ['A', 6, 'C'],
      ['A', 7, 'C'],
    ]);
  }

  {
    const expectedError = new TypeError('not iterable');
    const badIterable = { [Symbol.iterator]() { throw expectedError; } };
    const it1 = createIterator([1, 2], observableReturn);
    let caught;
    try {
      zip([it1, badIterable]);
    } catch (error) {
      caught = error;
    }
    assert.same(caught, expectedError, 'original error is preserved');
    assert.same(it1.returnCalls, 1, 'first iterator return called on non-iterable second element');
  }

  {
    const expectedError = new TypeError('inner return error');
    const throwingReturn = {
      return() {
        throw expectedError;
      },
    };
    const it1 = createIterator([1, 2], observableReturn);
    const it2 = createIterator([3, 4], throwingReturn);
    result = zip([it1, it2]);
    result.next();
    let caught;
    try {
      result.return();
    } catch (error) {
      caught = error;
    }
    assert.same(caught, expectedError, 'propagates the original error from inner return()');
    assert.same(it1.returnCalls, 1, 'closes the remaining iterator when another return throws');
  }

  if (DESCRIPTORS) {
    const expectedError = new Error('input value');
    const closed = [];
    const inner = createIterator([], {
      return() {
        closed.push('inner');
        return {};
      },
    });
    let step = 0;
    const input = {
      [Symbol.iterator]() {
        return this;
      },
      next() {
        if (!step++) return { done: false, value: inner };
        return defineProperty({ done: false }, 'value', {
          get() {
            throw expectedError;
          },
        });
      },
      return() {
        closed.push('input');
        return {};
      },
    };
    assert.throws(() => zip(input), error => error === expectedError, 'preserves the input value error');
    assert.deepEqual(closed, ['inner'], 'closes collected iterators without closing the input on a value error');
  }

  assert.throws(() => zip(['hello', [1, 2, 3]]), TypeError, 'rejects string iterables');
  assert.throws(() => zip([42, [1, 2, 3]]), TypeError, 'rejects number iterables');
  if (GLOBAL.document?.all !== undefined) assert.deepEqual(from(zip([[1, 2], [3]], document.all)), [[1, 3]], 'document.all as options');
  const all = GLOBAL.document?.implementation?.createHTMLDocument?.('').all;
  if (all !== undefined) assert.deepEqual(from(zip([[1, 2], [3]], all)), [[1, 3]], 'document.all from another document as options');
  assert.throws(() => zip([[1]], null), TypeError, 'rejects non-object options');
  assert.throws(() => zip([[1]], { mode: 'Shortest' }), TypeError, 'rejects incorrect mode');
  assert.throws(() => zip([[1]], { mode: 'longest', padding: 'a' }), TypeError, 'rejects non-object padding');
  assert.deepEqual(from(zip([[1]], { padding: 'a' })), [[1]], 'ignores padding in other modes');
  if (DESCRIPTORS) {
    let valueRead = false;
    function exhausted() {
      return {
        next() {
          return defineProperty({ done: true }, 'value', {
            get() {
              valueRead = true;
              throw new Error('The value of a done result must not be read');
            },
          });
        },
      };
    }
    assert.deepEqual(from(zip([exhausted(), [1, 2]])), [], 'shortest');
    assert.deepEqual(from(zip([[1], exhausted()], { mode: 'longest' })), [[1, undefined]], 'longest');
    assert.deepEqual(from(zip([exhausted(), exhausted()], { mode: 'strict' })), [], 'strict');
    assert.deepEqual(from(zip([[1], [2, 3]], {
      mode: 'longest',
      padding: { [Symbol.iterator]: exhausted },
    })), [[1, 2], [undefined, 3]], 'exhausted padding');
    assert.false(valueRead, 'the value of a done result is not read');
  }
  {
    // iterator-zip: .next() result must be validated as an object
    const primitiveNextIter = {
      [Symbol.iterator]() {
        return { next() { return 42; } };
      },
    };
    const normalIter = [1, 2, 3];
    const zipped = zip([primitiveNextIter, normalIter]);
    assert.throws(() => zipped.next(), TypeError, 'throws on non-object .next() result');
  }
  {
    const zipped = zip([{ next: () => ({ done: false, value: 1 }), return: () => zipped.next() }]);
    zipped.next();
    assert.throws(() => zipped.return(), TypeError, 'throws on re-entering a helper while it closes the iterators');
  }
  {
    let nested;
    const zipped = zip([createIterator([1], {
      return() {
        nested = zipped.next();
        return {};
      },
    })]);
    zipped.return();
    assert.deepEqual(nested, { value: undefined, done: true }, 'not started helper is completed before closing the iterators');
  }
});

QUnit.test('Iterator.zip, closing of iterators', assert => {
  const error = new Error('zip');
  let closed;

  function logReturn(name) {
    return {
      return() {
        closed.push(name);
        return {};
      },
    };
  }

  function throwingNext(name) {
    return {
      ...logReturn(name),
      next() { throw error; },
    };
  }

  closed = [];
  from(zip([createIterator([1], logReturn('a')), createIterator([], logReturn('b')), createIterator([1], logReturn('c'))]));
  assert.deepEqual(closed, ['c', 'a'], 'shortest: open iterators are closed in reverse order');

  closed = [];
  const strict = zip([createIterator([], logReturn('a')), createIterator([], throwingNext('b')), createIterator([], logReturn('c'))], { mode: 'strict' });
  assert.throws(() => strict.next(), thrown => thrown === error, 'strict: `next` error propagates');
  assert.deepEqual(closed, ['c'], 'strict: open iterators are closed on `next` error');

  closed = [];
  assert.throws(() => zip(createIterable([createIterator([], logReturn('a')), 42], logReturn('input'))), TypeError, 'incorrect input value');
  assert.deepEqual(closed, ['a', 'input'], 'collected iterators and input are closed on incorrect input value');

  closed = [];
  const input = createIterable([
    createIterator([], logReturn('a')),
    createIterator([], logReturn('b')),
    { [Symbol.iterator]() { throw error; } },
  ], logReturn('input'));
  assert.throws(() => withNonSpreadableArrays(() => zip(input)), thrown => thrown === error, 'error of incorrect input value propagates');
  assert.deepEqual(closed, ['b', 'a', 'input'], 'collected iterators are closed in reverse order before the input');
  checkNoArraySpecies(assert, () => {
    try {
      zip(input);
    } catch { /* empty */ }
  });

  function zipWithPadding(padding) {
    closed = [];
    return zip([createIterator([], logReturn('a')), createIterator([], logReturn('b'))], { mode: 'longest', padding });
  }

  zipWithPadding(createIterable([1, 2, 3], logReturn('padding')));
  assert.deepEqual(closed, ['padding'], 'longer padding is closed');

  zipWithPadding(createIterable([1], logReturn('padding')));
  assert.deepEqual(closed, [], 'exhausted padding is not closed');

  assert.throws(() => zipWithPadding({}), TypeError, 'padding is not iterable');
  assert.deepEqual(closed, ['b', 'a'], 'iterators are closed if padding is not iterable');

  assert.throws(() => zipWithPadding(createIterable([], throwingNext('padding'))), thrown => thrown === error, 'padding `next` error propagates');
  assert.deepEqual(closed, ['b', 'a'], 'iterators are closed on padding `next` error');

  assert.throws(() => zipWithPadding(createIterable([1, 2, 3], { return() { throw error; } })), thrown => thrown === error, 'padding `return` error propagates');
  assert.deepEqual(closed, ['b', 'a'], 'iterators are closed on padding `return` error');
});

if (DESCRIPTORS) QUnit.test('Iterator.zip copies open iterators over inherited setters', assert => {
  let closed = 0;
  const inner = createIterable([], {
    return() {
      closed++;
      return { done: true };
    },
  });
  const result = withIndexSetter(assert, install => {
    let count = 0;
    return zip(createIterable([], {
      next() {
        if (count++ < 2) return { value: inner, done: false };
        install();
        return { done: true };
      },
    }));
  });
  result.return();
  assert.same(closed, 2);
});
