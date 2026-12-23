import { checkNonThenableResults, checkThenableResults, createIterator, observableReturn } from '../helpers/helpers.js';
import { DESCRIPTORS, STRICT, STRICT_THIS } from '../helpers/constants.js';

import Promise from 'core-js-pure/es/promise';
import defineProperty from 'core-js-pure/es/object/define-property';
import AsyncIterator from 'core-js-pure/actual/async-iterator';

QUnit.test('AsyncIterator#every', assert => {
  const { every } = AsyncIterator.prototype;

  assert.isFunction(every);
  assert.arity(every, 1);
  assert.name(every, 'every');
  assert.nonEnumerable(AsyncIterator.prototype, 'every');

  const counters = [];

  return every.call(createIterator([1, 2, 3]), it => typeof it == 'number').then(result => {
    assert.true(result, 'basic functionality, +');
    return every.call(createIterator([1, 2, 3]), it => it === 2);
  }).then(result => {
    assert.false(result, 'basic functionality, -');
    return every.call(createIterator([1, 2, 3]), (value, counter) => {
      counters.push(counter);
      return true;
    });
  }).then(() => {
    assert.arrayEqual(counters, [0, 1, 2], 'counter incremented');
    return every.call(createIterator([1]), function (arg, counter) {
      assert.same(this, STRICT_THIS, 'this');
      assert.same(arguments.length, 2, 'arguments length');
      assert.same(arg, 1, 'argument');
      assert.same(counter, 0, 'counter');
    });
  }).then(() => {
    return every.call(createIterator([1]), () => { throw 42; });
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error');
  }).then(() => {
    return every.call(
      createIterator([1], { return() { throw 43; } }),
      () => { throw 42; },
    );
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error even if return() throws');
  });
});

QUnit.test('AsyncIterator#every, closing the source', assert => {
  const { every } = AsyncIterator.prototype;
  const error = new Error('predicate');

  function closes(callback, message) {
    const iterator = createIterator([1, 2], observableReturn);
    return every.call(iterator, callback).then(() => {
      assert.avoid(message);
    }, error_ => {
      assert.same(error_, error, message);
      assert.same(iterator.returnCalls, 1, `${ message }: closed once`);
    });
  }

  return closes(() => { throw error; }, 'predicate exception').then(() => {
    return closes(() => Promise.reject(error), 'predicate rejection');
  }).then(() => {
    const iterator = createIterator([1, 2, 3], observableReturn);
    return every.call(iterator, it => it !== 2).then(result => {
      assert.false(result, 'mismatch');
      assert.same(iterator.returnCalls, 1, 'mismatch: closed once');
    });
  });
});

QUnit.test('AsyncIterator#every, results of the callback', assert => {
  const { every } = AsyncIterator.prototype;

  return Promise.all([
    every.call(createIterator([1, 2]), () => Promise.resolve(true)).then(it => assert.true(it, 'promise, match')),
    every.call(createIterator([1, 2]), it => Promise.resolve(it === 1)).then(it => assert.false(it, 'promise, no match')),
    every.call(createIterator([1, 2]), () => ({})).then(it => assert.true(it, 'object')),
  ]);
});

QUnit.test('AsyncIterator#every, thenable results of the callback', assert => {
  const { every } = AsyncIterator.prototype;
  return checkThenableResults(assert, (iterator, callback) => every.call(iterator, callback));
});

QUnit.test('AsyncIterator#every, non-thenable results of the callback', assert => {
  const { every } = AsyncIterator.prototype;
  return checkNonThenableResults(assert, (iterator, callback) => every.call(iterator, callback));
});

QUnit.test('AsyncIterator#every, rejection on validation errors', assert => {
  const { every } = AsyncIterator.prototype;
  const promises = [];

  // promise callbacks convert synchronous errors to rejections, so call the method outside of them
  function rejects(promise, Type) {
    promises.push(promise.then(() => assert.avoid(), error => assert.true(error instanceof Type)));
  }

  if (STRICT) {
    rejects(every.call(undefined, () => { /* empty */ }), TypeError);
    rejects(every.call(null, () => { /* empty */ }), TypeError);
  }

  rejects(every.call(createIterator([1]), undefined), TypeError);
  rejects(every.call(createIterator([1]), null), TypeError);
  rejects(every.call(createIterator([1]), {}), TypeError);

  if (DESCRIPTORS) {
    let read = false;
    const iterator = defineProperty({}, 'next', { get() {
      read = true;
      throw new RangeError();
    } });

    rejects(every.call(iterator, () => { /* empty */ }), RangeError);
    assert.true(read, '`next` is read synchronously');
    // the callback is validated before reading `next`
    rejects(every.call(iterator, {}), TypeError);
  }

  return Promise.all(promises);
});
