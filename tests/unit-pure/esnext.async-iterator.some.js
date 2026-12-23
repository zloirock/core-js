import { checkNonThenableResults, checkThenableResults, createIterator, observableReturn } from '../helpers/helpers.js';
import { DESCRIPTORS, STRICT, STRICT_THIS } from '../helpers/constants.js';

import Promise from 'core-js-pure/es/promise';
import defineProperty from 'core-js-pure/es/object/define-property';
import AsyncIterator from 'core-js-pure/actual/async-iterator';

QUnit.test('AsyncIterator#some', assert => {
  const { some } = AsyncIterator.prototype;

  assert.isFunction(some);
  assert.arity(some, 1);
  assert.name(some, 'some');
  assert.nonEnumerable(AsyncIterator.prototype, 'some');

  const counters = [];

  return some.call(createIterator([1, 2, 3]), it => it === 2).then(result => {
    assert.true(result, 'basic functionality, +');
    return some.call(createIterator([1, 2, 3]), it => it === 4);
  }).then(result => {
    assert.false(result, 'basic functionality, -');
    return some.call(createIterator([1, 2, 3]), (value, counter) => {
      counters.push(counter);
      return false;
    });
  }).then(() => {
    assert.arrayEqual(counters, [0, 1, 2], 'counter incremented');
    return some.call(createIterator([1]), function (arg, counter) {
      assert.same(this, STRICT_THIS, 'this');
      assert.same(arguments.length, 2, 'arguments length');
      assert.same(arg, 1, 'argument');
      assert.same(counter, 0, 'counter');
    });
  }).then(() => {
    return some.call(createIterator([1]), () => { throw 42; });
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error');
  }).then(() => {
    return some.call(
      createIterator([1], { return() { throw 43; } }),
      () => { throw 42; },
    );
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error even if return() throws');
  }).then(() => {
    return some.call(
      createIterator([1, 2, 3], { return() { return 42; } }),
      it => it === 1,
    );
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.true(error instanceof TypeError, 'rejects when return() yields non-object on normal close');
  });
});

QUnit.test('AsyncIterator#some, closing the source', assert => {
  const { some } = AsyncIterator.prototype;
  const error = new Error('predicate');

  function closes(callback, message) {
    const iterator = createIterator([1, 2], observableReturn);
    return some.call(iterator, callback).then(() => {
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
    return some.call(iterator, it => it === 2).then(result => {
      assert.true(result, 'match');
      assert.same(iterator.returnCalls, 1, 'match: closed once');
    });
  });
});

QUnit.test('AsyncIterator#some, results of the callback', assert => {
  const { some } = AsyncIterator.prototype;

  return Promise.all([
    some.call(createIterator([1, 2]), it => Promise.resolve(it === 2)).then(it => assert.true(it, 'promise, match')),
    some.call(createIterator([1, 2]), () => Promise.resolve(false)).then(it => assert.false(it, 'promise, no match')),
    some.call(createIterator([1, 2]), () => ({})).then(it => assert.true(it, 'object')),
  ]);
});

QUnit.test('AsyncIterator#some, thenable results of the callback', assert => {
  const { some } = AsyncIterator.prototype;
  return checkThenableResults(assert, (iterator, callback) => some.call(iterator, callback));
});

QUnit.test('AsyncIterator#some, non-thenable results of the callback', assert => {
  const { some } = AsyncIterator.prototype;
  return checkNonThenableResults(assert, (iterator, callback) => some.call(iterator, callback));
});

QUnit.test('AsyncIterator#some, rejection on validation errors', assert => {
  const { some } = AsyncIterator.prototype;
  const promises = [];

  // promise callbacks convert synchronous errors to rejections, so call the method outside of them
  function rejects(promise, Type) {
    promises.push(promise.then(() => assert.avoid(), error => assert.true(error instanceof Type)));
  }

  if (STRICT) {
    rejects(some.call(undefined, () => { /* empty */ }), TypeError);
    rejects(some.call(null, () => { /* empty */ }), TypeError);
  }

  rejects(some.call(createIterator([1]), undefined), TypeError);
  rejects(some.call(createIterator([1]), null), TypeError);
  rejects(some.call(createIterator([1]), {}), TypeError);

  if (DESCRIPTORS) {
    let read = false;
    const iterator = defineProperty({}, 'next', { get() {
      read = true;
      throw new RangeError();
    } });

    rejects(some.call(iterator, () => { /* empty */ }), RangeError);
    assert.true(read, '`next` is read synchronously');
    // the callback is validated before reading `next`
    rejects(some.call(iterator, {}), TypeError);
  }

  return Promise.all(promises);
});
