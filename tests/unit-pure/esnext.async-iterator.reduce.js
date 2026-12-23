import { checkNonThenableResults, checkThenableResults, createIterator, observableReturn } from '../helpers/helpers.js';
import { DESCRIPTORS, STRICT, STRICT_THIS } from '../helpers/constants.js';

import Promise from 'core-js-pure/es/promise';
import defineProperty from 'core-js-pure/es/object/define-property';
import AsyncIterator from 'core-js-pure/actual/async-iterator';

QUnit.test('AsyncIterator#reduce', assert => {
  const { reduce } = AsyncIterator.prototype;

  assert.isFunction(reduce);
  assert.arity(reduce, 1);
  assert.name(reduce, 'reduce');
  assert.nonEnumerable(AsyncIterator.prototype, 'reduce');

  return reduce.call(createIterator([1, 2, 3]), (a, b) => a + b, 1).then(it => {
    assert.same(it, 7, 'basic functionality, initial');
    return reduce.call(createIterator([2]), function (a, b, counter) {
      assert.same(this, STRICT_THIS, 'this');
      assert.same(arguments.length, 3, 'arguments length');
      assert.same(a, 1, 'argument 1');
      assert.same(b, 2, 'argument 2');
      assert.same(counter, 0, 'counter');
    }, 1);
  }).then(() => {
    return reduce.call(createIterator([1, 2, 3]), (a, b) => a + b);
  }).then(it => {
    assert.same(it, 6, 'basic functionality, no initial');
    // counter increments unconditionally, so first reducer call gets counter=1
    const countersNoInit = [];
    return reduce.call(createIterator([10, 20, 30]), (a, b, counter) => {
      countersNoInit.push(counter);
      return a + b;
    }).then(() => {
      assert.deepEqual(countersNoInit, [1, 2], 'counter without initial value');
    });
  }).then(() => {
    return reduce.call(createIterator([1]), () => { throw 42; }, 1);
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error');
  });
});

QUnit.test('AsyncIterator#reduce, empty iterator without an initial value', assert => {
  const { reduce } = AsyncIterator.prototype;
  return reduce.call(createIterator([]), (a, b) => a + b).then(() => {
    assert.avoid();
  }, error => {
    assert.true(error instanceof TypeError);
  });
});

QUnit.test('AsyncIterator#reduce, closing the source', assert => {
  const { reduce } = AsyncIterator.prototype;
  const error = new Error('reducer');

  function closes(callback, message) {
    const iterator = createIterator([1, 2], observableReturn);
    return reduce.call(iterator, callback, 0).then(() => {
      assert.avoid(message);
    }, error_ => {
      assert.same(error_, error, message);
      assert.same(iterator.returnCalls, 1, `${ message }: closed once`);
    });
  }

  return closes(() => { throw error; }, 'reducer exception').then(() => {
    return closes(() => Promise.reject(error), 'reducer rejection');
  });
});

QUnit.test('AsyncIterator#reduce, results of the callback', assert => {
  const { reduce } = AsyncIterator.prototype;

  return Promise.all([
    reduce.call(createIterator([1, 2, 3]), (a, b) => Promise.resolve(a + b)).then(it => assert.same(it, 6, 'promise')),
    reduce.call(createIterator([1, 2, 3]), (a, b) => ({ sum: a.sum + b }), { sum: 0 }).then(it => assert.deepEqual(it, { sum: 6 }, 'object')),
  ]);
});

QUnit.test('AsyncIterator#reduce, thenable results of the callback', assert => {
  const { reduce } = AsyncIterator.prototype;
  return checkThenableResults(assert, (iterator, callback) => reduce.call(iterator, callback, 0));
});

QUnit.test('AsyncIterator#reduce, non-thenable results of the callback', assert => {
  const { reduce } = AsyncIterator.prototype;
  return checkNonThenableResults(assert, (iterator, callback) => reduce.call(iterator, callback, 0));
});

QUnit.test('AsyncIterator#reduce, rejection on validation errors', assert => {
  const { reduce } = AsyncIterator.prototype;
  const promises = [];

  // promise callbacks convert synchronous errors to rejections, so call the method outside of them
  function rejects(promise, Type) {
    promises.push(promise.then(() => assert.avoid(), error => assert.true(error instanceof Type)));
  }

  if (STRICT) {
    rejects(reduce.call(undefined, () => { /* empty */ }, 1), TypeError);
    rejects(reduce.call(null, () => { /* empty */ }, 1), TypeError);
  }

  rejects(reduce.call(createIterator([1]), undefined, 1), TypeError);
  rejects(reduce.call(createIterator([1]), null, 1), TypeError);
  rejects(reduce.call(createIterator([1]), {}, 1), TypeError);

  if (DESCRIPTORS) {
    let read = false;
    const iterator = defineProperty({}, 'next', { get() {
      read = true;
      throw new RangeError();
    } });

    rejects(reduce.call(iterator, () => { /* empty */ }, 1), RangeError);
    assert.true(read, '`next` is read synchronously');
    // the callback is validated before reading `next`
    rejects(reduce.call(iterator, {}, 1), TypeError);
  }

  return Promise.all(promises);
});
