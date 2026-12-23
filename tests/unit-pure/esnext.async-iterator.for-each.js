import { checkNonThenableResults, checkThenableResults, createIterator, observableReturn } from '../helpers/helpers.js';
import { DESCRIPTORS, STRICT, STRICT_THIS } from '../helpers/constants.js';

import Promise from 'core-js-pure/es/promise';
import defineProperty from 'core-js-pure/es/object/define-property';
import AsyncIterator from 'core-js-pure/actual/async-iterator';

QUnit.test('AsyncIterator#forEach', assert => {
  const { forEach } = AsyncIterator.prototype;

  assert.isFunction(forEach);
  assert.arity(forEach, 1);
  assert.name(forEach, 'forEach');
  assert.nonEnumerable(AsyncIterator.prototype, 'forEach');

  const array = [];
  const counters = [];

  return forEach.call(createIterator([1, 2, 3]), it => array.push(it)).then(() => {
    assert.arrayEqual(array, [1, 2, 3], 'basic functionality');
    return forEach.call(createIterator([1, 2, 3]), (value, counter) => counters.push(counter));
  }).then(() => {
    assert.arrayEqual(counters, [0, 1, 2], 'counter incremented');
    return forEach.call(createIterator([1]), function (arg, counter) {
      assert.same(this, STRICT_THIS, 'this');
      assert.same(arguments.length, 2, 'arguments length');
      assert.same(arg, 1, 'argument');
      assert.same(counter, 0, 'counter');
    });
  }).then(() => {
    return forEach.call(createIterator([1]), () => { throw 42; });
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error');
  }).then(() => {
    return forEach.call(
      createIterator([1], { return() { throw 43; } }),
      () => { throw 42; },
    );
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error even if return() throws');
  });
});

QUnit.test('AsyncIterator#forEach, closing the source', assert => {
  const { forEach } = AsyncIterator.prototype;
  const error = new Error('callback');

  function closes(callback, message) {
    const iterator = createIterator([1, 2], observableReturn);
    return forEach.call(iterator, callback).then(() => {
      assert.avoid(message);
    }, error_ => {
      assert.same(error_, error, message);
      assert.same(iterator.returnCalls, 1, `${ message }: closed once`);
    });
  }

  return closes(() => { throw error; }, 'callback exception').then(() => {
    return closes(() => Promise.reject(error), 'callback rejection');
  });
});

QUnit.test('AsyncIterator#forEach, thenable results of the callback', assert => {
  const { forEach } = AsyncIterator.prototype;
  return checkThenableResults(assert, (iterator, callback) => forEach.call(iterator, callback));
});

QUnit.test('AsyncIterator#forEach, non-thenable results of the callback', assert => {
  const { forEach } = AsyncIterator.prototype;
  return checkNonThenableResults(assert, (iterator, callback) => forEach.call(iterator, callback));
});

QUnit.test('AsyncIterator#forEach, rejection on validation errors', assert => {
  const { forEach } = AsyncIterator.prototype;
  const promises = [];

  // promise callbacks convert synchronous errors to rejections, so call the method outside of them
  function rejects(promise, Type) {
    promises.push(promise.then(() => assert.avoid(), error => assert.true(error instanceof Type)));
  }

  if (STRICT) {
    rejects(forEach.call(undefined, () => { /* empty */ }), TypeError);
    rejects(forEach.call(null, () => { /* empty */ }), TypeError);
  }

  rejects(forEach.call(createIterator([1]), undefined), TypeError);
  rejects(forEach.call(createIterator([1]), null), TypeError);
  rejects(forEach.call(createIterator([1]), {}), TypeError);

  if (DESCRIPTORS) {
    let read = false;
    const iterator = defineProperty({}, 'next', { get() {
      read = true;
      throw new RangeError();
    } });

    rejects(forEach.call(iterator, () => { /* empty */ }), RangeError);
    assert.true(read, '`next` is read synchronously');
    // the callback is validated before reading `next`
    rejects(forEach.call(iterator, {}), TypeError);
  }

  return Promise.all(promises);
});
